import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, doc, getDoc, deleteDoc } from 'firebase/firestore'; // Added deleteDoc
import { db } from '../firebaseConfig';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from './ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'; // Added AlertDialog imports

interface CustomField {
  label: string;
  type: string;
  required: boolean;
  options?: string;
}

interface Registration {
  id: string;
  userId: string; // Changed from studentId to userId
  name?: string; // To be populated from users collection
  email?: string; // To be populated from users collection
  paymentFees?: number; // Added paymentFees field
  paymentStatus?: string; // Added paymentStatus field
  [key: string]: any; // For dynamic custom fields
}

interface EventData {
  registrationFields?: CustomField[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
}

const ViewEventRegistrationsModal: React.FC<Props> = ({ isOpen, onClose, eventId, eventName }) => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [eventData, setEventData] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);

  // Added fetchData to useCallback to avoid re-creation on every render
  const fetchData = async () => {
    console.log('fetchData started for eventId:', eventId, 'eventName:', eventName); // Log start
    if (!eventId) {
      console.log('No eventId, returning.');
      return;
    }
    setLoading(true);
    try {
      // Fetch event data to get custom registration fields
      const eventDocRef = doc(db, "events", eventId);
      const eventDocSnap = await getDoc(eventDocRef);
      console.log('Event document snapshot exists:', eventDocSnap.exists()); // Log event doc existence
      if (eventDocSnap.exists()) {
        const data = eventDocSnap.data() as EventData;
        setEventData(data);
        console.log('Event data fetched:', data);
      } else {
        console.log('Event document does not exist for eventId:', eventId);
      }

      const registrationsQuery = query(collection(db, "registrations"), where("eventId", "==", eventId));
      const registrationSnapshot = await getDocs(registrationsQuery);
      console.log('Registrations query snapshot docs length:', registrationSnapshot.docs.length);
      const registrationsData = registrationSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Registration[];
      console.log('Raw registrations data:', registrationsData);

      // Fetch user data for each registration and merge custom fields
      const populatedRegistrations = await Promise.all(registrationsData.map(async (reg) => {
        const userDoc = await getDoc(doc(db, "users", reg.userId));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          return { ...reg, name: userData.name, email: userData.email };
        }
        return reg;
      }));
      console.log('Populated registrations data:', populatedRegistrations);

      setRegistrations(populatedRegistrations);
    } catch (error) {
      console.error("Error fetching registrations: ", error);
    }
    setLoading(false);
    console.log('fetchData finished. Final registrations state:', registrations);
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, eventId]); // Added fetchData to dependency array

  const handleDeleteRegistration = async (registrationId: string) => {
    try {
      await deleteDoc(doc(db, "registrations", registrationId));
      fetchData(); // Call fetchData to update the list
      // Optionally show a toast notification
    } catch (error) {
      console.error("Error deleting registration: ", error);
      // Optionally show an error toast
    }
  };

  const downloadCSV = () => {
    const customHeaders = eventData?.registrationFields?.map(field => field.label) || [];
    const headers = ["S.No.", ...customHeaders, "Payment Status"];

    const rows = registrations.map((reg, index) => {
      const sNo = (index + 1).toString();
      const customValues = customHeaders.map(header => {
        if (header === 'Event Fee') {
          return `Rs. ${reg[header] || 0}/-`;
        }
        return reg[header] || 'N/A';
      });
      const paymentStatus = reg.paymentStatus || 'N/A'; // Get payment status
      return [sNo, ...customValues, paymentStatus].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${eventName}_registrations.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Registrations for {eventName}</DialogTitle>
          <DialogDescription>Total Registrations: {registrations.length}</DialogDescription>
        </DialogHeader>
        {loading ? (
          <p>Loading registrations...</p>
        ) : (
          <>
            <Button onClick={downloadCSV} disabled={registrations.length === 0}>Download as CSV</Button>
            <div className="mt-4 max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>S.No.</TableHead>
                    {eventData?.registrationFields?.map((field, index) => (
                      <TableHead key={index}>{field.label}</TableHead>
                    ))}
                    <TableHead>Payment Status</TableHead>
                    <TableHead>Actions</TableHead> {/* Added Actions column */}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {registrations.map((reg, index) => (
                    <TableRow key={reg.id}>
                      <TableCell>{index + 1}</TableCell>
                      {eventData?.registrationFields?.map((field, idx) => (
                        <TableCell key={idx}>{ 
                          field.label === 'Event Fee'
                            ? `Rs. ${reg[field.label] || 0}/-`
                            : reg[field.label] || 'N/A'
                        }</TableCell>
                      ))}
                      <TableCell>{reg.paymentStatus || 'N/A'}</TableCell>
                      <TableCell> {/* Added Actions cell */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">Remove</Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently remove this registration.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteRegistration(reg.id)}>Remove</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ViewEventRegistrationsModal;
