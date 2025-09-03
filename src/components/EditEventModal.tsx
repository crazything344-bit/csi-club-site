
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import EditEventForm from './EditEventForm';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  event: any;
  onFinished: () => void;
}

const EditEventModal: React.FC<Props> = ({ isOpen, onClose, event, onFinished }) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Edit Event</DialogTitle>
        </DialogHeader>
        <EditEventForm event={event} onFinished={onFinished} />
      </DialogContent>
    </Dialog>
  );
};

export default EditEventModal;
