import React, { useEffect, useState } from 'react';
import type {
  AppPage,
  ConfirmedHisaabEntry,
  ExtractedHisaab,
  HisaabReport,
} from './types/hisaab';
import { calculateVerification, getFormulaById } from './lib/accounting';
import { createReportId, hisaabStorage } from './lib/storage';
import { createEmptyManualExtraction } from './services/aiExtractionService';
import { Header } from './components/Header';
import { DashboardPage } from './pages/DashboardPage';
import { UploadPage, type UploadDraftState } from './pages/UploadPage';
import { ReportPage } from './pages/ReportPage';
import { HistoryPage } from './pages/HistoryPage';

const INITIAL_DRAFT: UploadDraftState = {
  imageFile: null,
  imagePreviewUrl: null,
  extractedData: null,
  source: 'ai',
  step: 'upload',
};

function entryToExtracted(entry: ConfirmedHisaabEntry): ExtractedHisaab {
  return {
    date: { value: entry.date, needsConfirmation: false },
    sales: { value: entry.sales, needsConfirmation: false },
    commissionsGiven: { value: entry.commissionsGiven, needsConfirmation: false },
    upiPayment: { value: entry.upiPayment, needsConfirmation: false },
    cashGivenToSuppliers: { value: entry.cashGivenToSuppliers, needsConfirmation: false },
    previousCash: { value: entry.previousCash, needsConfirmation: false },
    balanceCash: { value: entry.balanceCash, needsConfirmation: false },
  };
}

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<AppPage>('dashboard');
  const [reports, setReports] = useState<HisaabReport[]>(() =>
    hisaabStorage.listReports()
  );
  const [uploadDraft, setUploadDraft] = useState<UploadDraftState>(INITIAL_DRAFT);
  const [activeReportState, setActiveReportState] = useState<{
    report: HisaabReport;
    isSaved: boolean;
  } | null>(null);
  const [editingMeta, setEditingMeta] = useState<{
    id: string;
    createdAt: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (uploadDraft.imagePreviewUrl) {
        URL.revokeObjectURL(uploadDraft.imagePreviewUrl);
      }
    };
  }, [uploadDraft.imagePreviewUrl]);

  const handleNavigate = (page: AppPage) => {
    if (page === 'report' && !activeReportState) {
      setCurrentPage('dashboard');
      return;
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCalculate = (
    entry: ConfirmedHisaabEntry,
    formulaId: string,
    source: 'ai' | 'manual'
  ) => {
    const formula = getFormulaById(formulaId);
    const calculation = calculateVerification(entry, formula);
    const now = new Date().toISOString();

    const report: HisaabReport = {
      id: editingMeta?.id ?? createReportId(),
      createdAt: editingMeta?.createdAt ?? now,
      updatedAt: now,
      entry,
      calculation,
      source,
    };

    setActiveReportState({ report, isSaved: false });
    setCurrentPage('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveReport = () => {
    if (!activeReportState) return;
    const savedAt = new Date().toISOString();
    const updatedReport: HisaabReport = {
      ...activeReportState.report,
      updatedAt: savedAt,
    };
    const nextReports = hisaabStorage.saveReport(updatedReport);
    setReports(nextReports);
    setActiveReportState({ report: updatedReport, isSaved: true });
    setEditingMeta({ id: updatedReport.id, createdAt: updatedReport.createdAt });
  };

  const handleEditValues = () => {
    if (!activeReportState) return;
    const { report } = activeReportState;
    setEditingMeta({ id: report.id, createdAt: report.createdAt });
    setUploadDraft((prev) => ({
      ...prev,
      extractedData: entryToExtracted(report.entry),
      source: report.source,
      step: 'review',
    }));
    setCurrentPage('upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadAnother = () => {
    setUploadDraft((prev) => {
      if (prev.imagePreviewUrl) {
        URL.revokeObjectURL(prev.imagePreviewUrl);
      }
      return INITIAL_DRAFT;
    });
    setActiveReportState(null);
    setEditingMeta(null);
    setCurrentPage('upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartManualEntry = () => {
    setUploadDraft((prev) => {
      if (prev.imagePreviewUrl) {
        URL.revokeObjectURL(prev.imagePreviewUrl);
      }
      return {
        imageFile: null,
        imagePreviewUrl: null,
        extractedData: createEmptyManualExtraction(),
        source: 'manual',
        step: 'review',
      };
    });
    setActiveReportState(null);
    setEditingMeta(null);
    setCurrentPage('upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewReport = (report: HisaabReport) => {
    setActiveReportState({ report, isSaved: true });
    setEditingMeta({ id: report.id, createdAt: report.createdAt });
    setCurrentPage('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteReport = (id: string) => {
    const nextReports = hisaabStorage.deleteReport(id);
    setReports(nextReports);
    if (activeReportState?.report.id === id) {
      setActiveReportState(null);
      setEditingMeta(null);
    }
  };

  return (
    <div className="min-h-screen bg-ivory-50 text-zinc-900">
      <Header
        currentPage={currentPage}
        onNavigate={handleNavigate}
        historyCount={reports.length}
      />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pb-12 sm:pt-8">
        {currentPage === 'dashboard' && (
          <DashboardPage
            reports={reports}
            onNavigate={handleNavigate}
            onViewReport={handleViewReport}
            onManualEntry={handleStartManualEntry}
          />
        )}

        {currentPage === 'upload' && (
          <UploadPage
            draft={uploadDraft}
            onUpdateDraft={setUploadDraft}
            onCalculate={handleCalculate}
          />
        )}

        {currentPage === 'report' && activeReportState && (
          <ReportPage
            report={activeReportState.report}
            isSaved={activeReportState.isSaved}
            onSaveReport={handleSaveReport}
            onEditValues={handleEditValues}
            onUploadAnother={handleUploadAnother}
          />
        )}

        {currentPage === 'history' && (
          <HistoryPage
            reports={reports}
            onViewReport={handleViewReport}
            onDeleteReport={handleDeleteReport}
            onNavigate={handleNavigate}
          />
        )}
      </main>
    </div>
  );
};

export default App;
