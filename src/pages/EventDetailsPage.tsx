import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { Calendar, MapPin, Users, Clock, Download, ArrowLeft } from 'lucide-react';
import { getDriveDirectLink } from '@/lib/utils';
import ViewRegistrationDetailsModal from '@/components/ViewRegistrationDetailsModal';
import { useToast } from '@/hooks/use-toast';
import LoginModal from '@/components/LoginModal';

interface Event {
  id: string;
  name: string;
  description: string;
  flyoverDescription: string;
  location: string;
  imageUrl: string;
  status: 'upcoming' | 'past' | 'cancelled';
  attendees: number;
  fee: number;
  date: any;
  registrationDeadline: any;
  rulebookUrl?: string;
}

const EventDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user] = useAuthState(auth);
  const [isRegistered, setIsRegistered] = useState(false);
  const [userRegistration, setUserRegistration] = useState<any>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [registrationCount, setRegistrationCount] = useState<number>(0);
  const { toast } = useToast();

  useEffect(() => {
    const fetchEventAndRegistration = async () => {
      if (!id) {
        setError("Event ID is missing.");
        setLoading(false);
        return;
      }
      try {
        const eventRef = doc(db, "events", id);
        const eventSnap = await getDoc(eventRef);

        if (eventSnap.exists()) {
          const eventData = { id: eventSnap.id, ...eventSnap.data() } as Event;
          setEvent(eventData);

          if (eventData.status !== 'upcoming') {
            const registrationsRef = collection(db, 'registrations');
            const q = query(registrationsRef, where('eventId', '==', id));
            const querySnapshot = await getDocs(q);
            setRegistrationCount(querySnapshot.size);
          }
        } else {
          setError("Event not found.");
        }

        if (user) {
          const registrationsRef = collection(db, 'registrations');
          const q = query(registrationsRef, where('eventId', '==', id), where('userId', '==', user.uid));
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            setIsRegistered(true);
            setUserRegistration({ id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() });
          } else {
            setIsRegistered(false);
            setUserRegistration(null);
          }
        }

      } catch (err) {
        console.error("Error fetching event or registration: ", err);
        setError("Failed to load event details.");
      } finally {
        setLoading(false);
      }
    };

    fetchEventAndRegistration();
  }, [id, user]);

  const handleRegisterClick = () => {
    if (!user) {
      toast({ title: "Login Required", description: "Please log in to register for this event.", variant: "destructive" });
      setIsLoginModalOpen(true);
    } else {
      // This case should ideally not be reached if the button is conditionally rendered
      // but as a fallback, navigate to registration page
      window.location.href = `/register/${id}`;
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading event details...</div>;
  }

  if (error) {
    return <div className="min-h-screen flex items-center justify-center">Error: {error}</div>;
  }

  if (!event) {
    return <div className="min-h-screen flex items-center justify-center">Event not found.</div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <Button onClick={() => navigate(-1)} variant="outline" className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
      <Card className="max-w-4xl mx-auto mt-10">
        <CardHeader>
          <CardTitle className="text-3xl font-playfair font-bold">{event.name}</CardTitle>
          <p className="text-muted-foreground">{event.flyoverDescription}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="relative overflow-hidden rounded-lg">
            {/* {console.log('Event Image URL:', event.imageUrl)} */}
            <img
              loading="lazy"
              src={event.image && (event.image.startsWith('/uploads/') || event.image.startsWith('http'))
                  ? event.image
                  : getDriveDirectLink(event.image) || 'placeholder.svg'}
              alt={event.name}
              className="w-full h-96 object-cover"
            />
            <div className="absolute top-4 left-4 z-10">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  event.status === 'upcoming'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {event.status === 'upcoming' ? 'Upcoming' : 'Completed'}
              </span>
            </div>
          </div>

          <p className="text-lg text-foreground leading-relaxed">{event.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
            <div className="flex items-center">
              <Calendar className="w-4 h-4 mr-2 text-primary" />
              {event.date && event.date.toDate
                ? format(new Date(event.date.toDate()), 'PPP')
                : 'Date not set'}
            </div>
            <div className="flex items-center">
              <MapPin className="w-4 h-4 mr-2 text-primary" />
              {event.location || 'Online'}
            </div>
            <div className="flex items-center">
              <Users className="w-4 h-4 mr-2 text-primary" />
              {event.status === 'upcoming'
                ? `${event.attendees || 0} Expected Attendees`
                : `${registrationCount} Attended`
              }
            </div>
            {event.registrationDeadline && (
              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-2 text-primary" />
                Registration closes:{' '}
                {format(new Date(event.registrationDeadline.toDate()), 'PPP p')}
              </div>
            )}
          </div>

          <div className="flex gap-4 mt-6">
            {user && event.rulebookUrl && (
                <a href={getDriveDirectLink(event.rulebookUrl)} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline">
                        <Download className="mr-2 h-4 w-4" />
                        Download Rulebook
                    </Button>
                </a>
            )}
          </div>
        </CardContent>
      </Card>
      {userRegistration && (
        <ViewRegistrationDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          registration={userRegistration}
        />
      )}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </div>
  );
};

export default EventDetailsPage;