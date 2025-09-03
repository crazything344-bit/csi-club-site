import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ViewRegistrationDetailsModal from '../../components/ViewRegistrationDetailsModal'; // Assuming this component will be created

interface Registration {
  id: string;
  eventId: string;
  formData: {
    Name: string;
    Email: string;
    paymentStatus: string;
    eventFee: number;
    [key: string]: any;
  };
}

interface Event {
  id: string;
  name: string;
}

const ViewRegistrations = () => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [filteredRegistrations, setFilteredRegistrations] = useState<Registration[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedRegistration, setSelectedRegistration] = useState<Registration | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const eventsCollection = collection(db, 'events');
      const eventSnapshot = await getDocs(eventsCollection);
      const eventsData = eventSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Event[];
      setEvents(eventsData);

      const registrationsCollection = collection(db, 'registrations');
      const registrationSnapshot = await getDocs(registrationsCollection);
      const registrationsData = registrationSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Registration[];
      setRegistrations(registrationsData);
      setFilteredRegistrations(registrationsData);

    } catch (error) {
      console.error("Error fetching data: ", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getEventName = (eventId: string) => {
    const event = events.find(e => e.id === eventId);
    return event ? event.name : 'Unknown Event';
  };

  const handleEventChange = (eventId: string) => {
    setSelectedEvent(eventId);
    if (eventId === 'all') {
      setFilteredRegistrations(registrations);
    } else {
      setFilteredRegistrations(registrations.filter(reg => reg.eventId === eventId));
    }
  };

  const handleViewDetails = (registration: Registration) => {
    setSelectedRegistration(registration);
    setIsDetailsModalOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>All Registrations</CardTitle>
          <div className="w-[280px]">
            <Select value={selectedEvent} onValueChange={handleEventChange}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by event" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Events</SelectItem>
                {events.map(event => (
                  <SelectItem key={event.id} value={event.id}>{event.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading registrations...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Payment Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRegistrations.map(reg => (
                  <TableRow key={reg.id}>
                    <TableCell>{getEventName(reg.eventId)}</TableCell>
                    <TableCell>{reg.formData.Name || 'N/A'}</TableCell>
                    <TableCell>{reg.formData.Email || 'N/A'}</TableCell>
                    <TableCell>{reg.formData.eventFee || 'N/A'}</TableCell>
                    <TableCell>{reg.formData.paymentStatus === 'Success' ? 'Success' : 'Failed'}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => handleViewDetails(reg)}>
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {selectedRegistration && (
        <ViewRegistrationDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          registration={selectedRegistration}
        />
      )}
    </>
  );
};

export default ViewRegistrations;