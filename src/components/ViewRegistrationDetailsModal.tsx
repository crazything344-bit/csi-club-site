import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface Registration {
  id: string;
  eventId: string;
  formData: { [key: string]: any };
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  registration: Registration | null;
}

const ViewRegistrationDetailsModal = ({ isOpen, onClose, registration }: Props) => {
  if (!registration) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Registration Details</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {registration.formData && Object.entries(registration.formData).map(([key, value]) => (
            <div key={key} className="grid grid-cols-4 items-center gap-4">
              <p className="col-span-1 text-right font-semibold">{key}</p>
              <p className="col-span-3">{String(value)}</p>
            </div>
          ))}
          {!registration.formData && <p className="text-center text-muted-foreground">No registration details available.</p>}
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ViewRegistrationDetailsModal;