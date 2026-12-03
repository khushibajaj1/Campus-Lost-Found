import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ItemForm from '../components/ItemForm';
import { itemsApi } from '../services';
import { useToast } from '../context/ToastContext';

function ReportItem({ type }) {
  const navigate = useNavigate();
  const toast = useToast();
  const isLost = type === 'lost';
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={isLost ? 'Report a lost item' : 'Report a found item'}
        subtitle={isLost ? 'The more detail you add, the easier it is for a finder to recognise your item.' : 'Thank you for helping. Private identifying details stay hidden so only the real owner can claim it.'} />
      <ItemForm type={type} submitLabel={isLost ? 'Post lost item' : 'Post found item'}
        onSubmit={async (fd) => { const { item } = await itemsApi.create(fd); toast.success('Listing posted'); navigate(`/items/${item.id}`); }} />
    </div>
  );
}

export const ReportLost = () => <ReportItem type="lost" />;
export const ReportFound = () => <ReportItem type="found" />;
