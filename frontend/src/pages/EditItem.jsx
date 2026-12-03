import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ItemForm from '../components/ItemForm';
import ErrorState from '../components/ErrorState';
import LoadingSpinner from '../components/LoadingSpinner';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { itemsApi } from '../services';

export default function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: item, loading, error, refetch } = useFetch(async () => (await itemsApi.get(id)).item, [id]);
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!item.isOwner) return <ErrorState message="You can only edit your own listings." />;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Edit listing" subtitle={item.title} actions={<Link to={`/items/${id}`} className="btn-secondary">Cancel</Link>} />
      <ItemForm key={item.id} type={item.itemType} initial={item} submitLabel="Save changes"
        onSubmit={async (fd) => { await itemsApi.update(id, fd); toast.success('Listing updated'); navigate(`/items/${id}`); }} />
    </div>
  );
}
