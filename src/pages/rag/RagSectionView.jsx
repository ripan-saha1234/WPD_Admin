import { useNavigate, useParams } from 'react-router-dom';
import { useRagAdmin } from './context/RagAdminContext';
import { getSectionByPath } from './ragSections';
import QuestionSetsPage from './questions/QuestionSetsPage';
import HookMessagesPage from './hooks/HookMessagesPage';
import SurveyAnalyticsTab from './tabs/SurveyAnalyticsTab';
import DocumentIngestionTab from './tabs/DocumentIngestionTab';
import TrackedPagesTab from './tabs/TrackedPagesTab';
import SessionsTab from './tabs/SessionsTab';
import ServicesCatalogTab from './tabs/ServicesCatalogTab';
import RetrievalPlaygroundTab from './tabs/RetrievalPlaygroundTab';
import PromptGuardrailsTab from './tabs/PromptGuardrailsTab';


function RagSectionView() {
  const { sectionPath } = useParams();
  const navigate = useNavigate();
  const section = getSectionByPath(sectionPath);
  const { refreshKey, showToast } = useRagAdmin();

  // 'conversations' is handled externally (legacy Leads & Conversations page)
  if (!section || section.id === 'conversations') {
    return (
      <div className="rag-section-missing">
        <p>Module not found.</p>
        <button type="button" onClick={() => navigate('/rag')}>
          Back to Chatbot Admin
        </button>
      </div>
    );
  }

  const commonProps = { refreshKey, showToast };

  switch (section.id) {
    case 'sessions':
      return <SessionsTab {...commonProps} />;
    case 'services':
      return <ServicesCatalogTab {...commonProps} />;
    case 'questions':

      return <QuestionSetsPage {...commonProps} />;
    case 'poll-results':
      return <SurveyAnalyticsTab {...commonProps} />;
    case 'documents':
      return <DocumentIngestionTab {...commonProps} />;
    case 'tracked-pages':
      return <TrackedPagesTab {...commonProps} />;
    case 'hook-messages':
      return <HookMessagesPage {...commonProps} />;
    case 'retrieval-playground':
      return <RetrievalPlaygroundTab {...commonProps} />;
    case 'prompt-guardrails':
      return <PromptGuardrailsTab {...commonProps} />;
    default:
      return null;
  }
}

export default RagSectionView;
