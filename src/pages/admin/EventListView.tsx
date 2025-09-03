import { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, writeBatch, query, where, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import ViewEventRegistrationsModal from '../../components/ViewEventRegistrationsModal';
import EditEventModal from '../../components/EditEventModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/use-toast';
import { auth } from '@/firebaseConfig';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Users, Clock, Download, ArrowLeft } from 'lucide-react';

interface Event {
  id: string;
  name: string;
  date: any;
  status: string;
  createdBy?: string;
  rulebookUrl?: string;
}

interface Registration {
  id: string;
  eventId: string;
}

const EventListView = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const { toast } = useToast();
  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    try {
      const eventsCollection = collection(db, 'events');
      const eventSnapshot = await getDocs(eventsCollection);
      const eventsData = eventSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Event[];
      
      const sortedEvents = eventsData.sort((a, b) => {
        const dateA = a.date?.toDate() || 0;
        const dateB = b.date?.toDate() || 0;
    
        if (a.status === 'upcoming' && b.status !== 'upcoming') {
          return -1;
        }
        if (a.status !== 'upcoming' && b.status === 'upcoming') {
          return 1;
        }
        return dateB - dateA; // Sort by date descending
      });

      setEvents(sortedEvents);

      const registrationsCollection = collection(db, 'registrations');
      const registrationSnapshot = await getDocs(registrationsCollection);
      const registrationsData = registrationSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Registration[];
      setRegistrations(registrationsData);

    } catch (error) {
      console.error("Error fetching data: ", error);
      toast({ title: "Error", description: "Failed to fetch data.", variant: "destructive" });
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getRegistrationCount = (eventId: string) => {
    return registrations.filter(reg => reg.eventId === eventId).length;
  };

  const handleDelete = async (eventId: string) => {
    try {
      const eventDocRef = doc(db, "events", eventId);
      const eventDocSnap = await getDoc(eventDocRef);

      if (eventDocSnap.exists()) {
        const eventData = eventDocSnap.data();
        const createdBy = eventData.createdBy;
        const currentUserId = auth.currentUser?.uid;

        if (currentUserId !== createdBy) {
          toast({ title: "Error", description: "You can only delete events you created.", variant: "destructive" });
          return;
        }
      } else {
        toast({ title: "Error", description: "Event not found.", variant: "destructive" });
        return;
      }

      await deleteDoc(doc(db, "events", eventId));
      const registrationsQuery = query(collection(db, "registrations"), where("eventId", "==", eventId));
      const registrationSnapshot = await getDocs(registrationsQuery);
      const batch = writeBatch(db);
      registrationSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      toast({ title: "Success", description: "Event and all its registrations have been deleted." });
      fetchData();
    } catch (error) {
      console.error("Error deleting event: ", error);
      toast({ title: "Error", description: "Failed to delete event.", variant: "destructive" });
    }
  };

  const handleViewRegistrations = (event: Event) => {
    setSelectedEvent(event);
    setIsViewModalOpen(true);
  };

  const handleEdit = (event: Event) => {
    setSelectedEvent(event);
    setIsEditModalOpen(true);
  };

  const filteredEvents = events.filter(event => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'upcoming') return event.status === 'upcoming';
    if (filterStatus === 'completed') return event.status !== 'upcoming';
    return true;
  });

  return (
    <div className="space-y-8">
      <Button onClick={() => navigate(-1)} variant="outline" className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <header>
        <h1 className="text-4xl font-playfair font-bold">
          <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Event List
          </span>
        </h1>
        <p className="text-muted-foreground">View, edit, and delete your events.</p>
      </header>

      <div className="flex gap-2 mb-4">
        <Button variant={filterStatus === 'all' ? 'default' : 'outline'} onClick={() => setFilterStatus('all')}>All</Button>
        <Button variant={filterStatus === 'upcoming' ? 'default' : 'outline'} onClick={() => setFilterStatus('upcoming')}>Upcoming</Button>
        <Button variant={filterStatus === 'completed' ? 'default' : 'outline'} onClick={() => setFilterStatus('completed')}>Completed</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {filterStatus === 'all' && 'All Events'}
            {filterStatus === 'upcoming' && 'Upcoming Events'}
            {filterStatus === 'completed' && 'Completed Events'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading events...</p>
          ) : (
            <div className="space-y-4">
              {filteredEvents.map(event => (
                <Card key={event.id} className="flex justify-between items-center p-4">
                  <div className="flex items-center gap-4">
                    <span className={`h-3 w-3 rounded-full ${event.status === 'upcoming' ? 'bg-blue-500' : 'bg-green-500'}`}></span>
                    <div>
                      <h3 className="font-semibold">{event.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {event.date?.toDate().toLocaleDateString()} - {getRegistrationCount(event.id)} registrations
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleViewRegistrations(event)}>View Registration</Button>
                    <Button variant="outline" size="sm" onClick={() => handleEdit(event)}>Edit</Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">Delete</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the event and all associated registrations.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(event.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedEvent && (
        <ViewEventRegistrationsModal 
          isOpen={isViewModalOpen} 
          onClose={() => setIsViewModalOpen(false)} 
          eventId={selectedEvent.id} 
          eventName={selectedEvent.name} 
        />
      )}

      {selectedEvent && (
        <EditEventModal 
          isOpen={isEditModalOpen} 
          onClose={() => setIsEditModalOpen(false)} 
          event={selectedEvent} 
          onFinished={() => {
            setIsEditModalOpen(false);
            fetchData();
          }}
        />
      )}
    </div>
  );
};

export default EventListView;
