import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchReviews,
  updateReviewDecision,
  escalateReview,
} from '../../store/slices/reviewSlice';
import { fetchVersions } from '../../store/slices/versionSlice';
import versionService from '../../services/versionService';
import { fetchDocuments } from '../../store/slices/documentSlice';
import SearchfilterBar from '../common/SearchfilterBar';
import EmptyState from '../common/EmptyState';
import { notify } from '../Notification';

const DECISION_OPTIONS = ['PENDING', 'APPROVED', 'REJECTED'];

function ReviewList() {
  const dispatch = useDispatch();
  const { items: reviews, loading, error } = useSelector((state) => state.reviews);
  const versions = useSelector((state) => state.versions.items);
  const user = useSelector((state) => state.auth.user);

  // Role permissions:
  // - QUALITY_REVIEWER (and PROJECT_DIRECTOR): review & approve/reject versions
  // - Everyone else (CONTENT_CREATOR, GUEST_OBSERVER): read-only view
  const canReview =
    user?.role === 'QUALITY_REVIEWER' ||
    user?.role === 'PROJECT_DIRECTOR';

  // Deciding: the list itself is already workspace-scoped by the backend
  // (assigned to you OR a document in one of your workspaces), and BOTH of
  // those reviewers may decide — no escalation required for workspace members.
  // Outsider reviewers never receive the review in the first place.
  const canDecide = (review) => canReview && review != null;

  // Only PROJECT_DIRECTOR can escalate/reassign reviews
  const canEscalate = user?.role === 'PROJECT_DIRECTOR';

  const [searchTerm, setSearchTerm] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('');
  // Document content viewer (reviewer can read the version content)
  const [viewing, setViewing] = useState(null); // { title, versionNumber, content, loading }

  useEffect(() => {
    dispatch(fetchReviews());
    dispatch(fetchVersions());
  }, [dispatch]);

  const getVersionLabel = (review) => {
    const version = versions.find(
      (v) => v.id === (review.version?.id || review.versionId)
    );
    return version ? `v${version.versionNumber}` : `#${review.version?.id || review.versionId || '?'}`;
  };

  const getDecision = (review) =>
    review.decision?.decision || review.decision || 'PENDING';

  const handleDecision = (id, decision) => {
    // Rejection requires remarks explaining why the document was rejected
    let feedbackNotes = `Marked as ${decision}`;
    if (decision === 'REJECTED') {
      const remarks = window.prompt(
        'Why are you rejecting this document? (remarks are required)'
      );
      if (remarks === null) return; // cancelled
      if (!remarks.trim()) {
        notify('Rejection remarks are required', 'error');
        return;
      }
      feedbackNotes = remarks.trim();
    }

    dispatch(
      updateReviewDecision({
        id,
        data: { decision, feedbackNotes },
      })
    ).then((res) => {
      if (res.meta.requestStatus === 'fulfilled') {
        notify(`Review marked as ${decision.toLowerCase()} — document status updated`);
        // Re-fetch documents so their status reflects the review decision
        dispatch(fetchDocuments());
      } else {
        notify(res.payload || 'Failed to update review', 'error');
      }
    });
  };

  // Load the reviewed version's content so the reviewer can read the document
  const handleViewContent = async (review) => {
    const versionId = review.version?.id || review.versionId;
    if (!versionId) {
      notify('No version attached to this review', 'error');
      return;
    }
    setViewing({ loading: true, title: '', versionNumber: '', content: '' });
    try {
      const version = await versionService.getById(versionId);
      setViewing({
        title: version.document?.title || `Document #${version.document?.id || version.documentId}`,
        versionNumber: version.versionNumber,
        content: version.contentDelta || '(no content)',
      });
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load document content', 'error');
      setViewing(null);
    }
  };

  const handleEscalate = (id) => {
    const input = window.prompt(
      'Reassign this review to reviewer user ID:',
      ''
    );
    if (input && Number(input) > 0) {
      dispatch(escalateReview({ id, newReviewerId: Number(input) })).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          notify('Review reassigned successfully');
        } else {
          notify(res.payload || 'Failed to escalate review', 'error');
        }
      });
    }
  };

  const filtered = reviews.filter((review) => {
    const matchesSearch = String(review.id).includes(searchTerm) ||
      getVersionLabel(review).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !decisionFilter || getDecision(review) === decisionFilter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <div className="page"><p className="loading-text">Loading reviews...</p></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reviews</h1>
          <p className="page-subtitle">Track review cycles and decisions on document versions.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <SearchfilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="Search reviews by id or version..."
        filterValue={decisionFilter}
        onFilterChange={setDecisionFilter}
        filterOptions={DECISION_OPTIONS}
        filterLabel="All decisions"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="✅"
          title="No reviews found"
          message={
            reviews.length === 0
              ? 'Documents appear here once a content creator submits them for review.'
              : 'No reviews match your search criteria.'
          }
        />
      ) : (
        <div className="table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Review</th>
                <th>Version</th>
                <th>Reviewer</th>
                <th>Decision</th>
                <th>Feedback</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((review) => (
                <tr key={review.id}>
                  <td className="table-title">#{review.id}</td>
                  <td>{getVersionLabel(review)}</td>
                  <td>
                    {review.assignedReviewer?.username ||
                      `User #${review.assignedReviewer?.id ?? review.reviewerId ?? '?'}`}
                  </td>
                  <td>
                    <span className={`badge badge-${getDecision(review).toLowerCase()}`}>
                      {getDecision(review)}
                    </span>
                  </td>
                  <td className="table-feedback">
                    {review.feedbackNotes || '-'}
                  </td>
                  <td>
                    <div className="table-actions">
                      {canReview ? (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleViewContent(review)}
                          >
                            View Content
                          </button>
                          {getDecision(review) === 'PENDING' && canDecide(review) && (
                            <>
                              <button
                                className="btn btn-success btn-sm"
                                onClick={() => handleDecision(review.id, 'APPROVED')}
                              >
                                Approve
                              </button>
                              <button
                                className="btn btn-warning btn-sm"
                                onClick={() => handleDecision(review.id, 'REJECTED')}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {canEscalate && getDecision(review) === 'PENDING' && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleEscalate(review.id)}
                            >
                              Escalate
                            </button>
                          )}
                          {/* Review deletion intentionally removed: reviews are
                              part of the audit trail and must not be deleted
                              from the review page. */}
                        </>
                      ) : (
                        <span className="row-subtitle">View only</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Document content viewer modal */}
      {viewing && (
        <div className="modal-overlay" onClick={() => setViewing(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header-row">
              <h3 className="panel-title">
                {viewing.loading
                  ? 'Loading content...'
                  : `${viewing.title} — v${viewing.versionNumber}`}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setViewing(null)}
              >
                Close
              </button>
            </div>
            {viewing.loading ? (
              <p className="loading-text">Loading document content...</p>
            ) : (
              <pre className="content-viewer">{viewing.content}</pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReviewList;
