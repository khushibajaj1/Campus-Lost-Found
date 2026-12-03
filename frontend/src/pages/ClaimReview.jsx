import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ClaimCard from '../components/ClaimCard';
import ClaimActions from '../components/ClaimActions';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge, { TypeBadge } from '../components/StatusBadge';
import { useFetch } from '../hooks/useFetch';
import { claimsApi, itemsApi } from '../services';

export default function ClaimReview() {
  const { id } = useParams();
  const { data, loading, error, refetch, reload } = useFetch(async () => {
    const [{ item }, { claims }] = await Promise.all([itemsApi.get(id), claimsApi.forItem(id)]);
    return { item, claims };
  }, [id]);
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error.status === 403 ? 'Only the listing owner can review its claims.' : error.message} onRetry={refetch} />;
  const { item, claims } = data;
  return (
    <>
      <PageHeader title={item.itemType === 'found' ? 'Review claims' : 'Review responses'}
        subtitle="Compare each claim with the private details you hold. Approving one claim closes the others."
        actions={<Link to={`/items/${id}`} className="btn-secondary">View listing</Link>} />
      <div className="card mb-6 flex flex-wrap items-center gap-3 p-4"><TypeBadge type={item.itemType} /><StatusBadge status={item.listingStatus} /><span className="font-semibold text-slate-900">{item.title}</span></div>
      {item.itemType === 'found' && item.additionalDetails && <p className="mb-6 rounded-xl bg-brand-50 p-4 text-sm text-brand-900"><span className="font-semibold">Your private details: </span>{item.additionalDetails}</p>}
      {claims.length === 0 ? <EmptyState icon="inbox" title="Nothing to review yet" message="You will get a notification when someone submits a claim." />
        : <div className="space-y-4">{claims.map((c) => <ClaimCard key={c.id} claim={c} showItem={false} showClaimant showHistory actions={<ClaimActions claim={c} onChanged={reload} />} />)}</div>}
    </>
  );
}
