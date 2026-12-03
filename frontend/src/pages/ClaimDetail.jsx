import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ClaimCard from '../components/ClaimCard';
import ClaimActions from '../components/ClaimActions';
import ErrorState from '../components/ErrorState';
import LoadingSpinner from '../components/LoadingSpinner';
import { useFetch } from '../hooks/useFetch';
import { claimsApi } from '../services';

export default function ClaimDetail() {
  const { id } = useParams();
  const { data: claim, loading, error, refetch, reload } = useFetch(async () => (await claimsApi.get(id)).claim, [id]);
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error.status === 403 ? 'You cannot view this claim.' : error.message} onRetry={refetch} />;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Claim details" actions={<Link to={claim.isOwnerView ? `/listings/${claim.item.id}/claims` : '/my-claims'} className="btn-secondary">{claim.isOwnerView ? 'All claims on this listing' : 'My claims'}</Link>} />
      <ClaimCard claim={claim} showClaimant={claim.isOwnerView} showHistory actions={claim.isOwnerView ? <ClaimActions claim={claim} onChanged={reload} /> : null} />
    </div>
  );
}
