
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

function RegisterPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<any>(null);
  const [user] = useAuthState(auth);
  const { toast } = useToast();

  // Form state
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [year, setYear] = useState('');
  const [prn, setPrn] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  useEffect(() => {
    if (id) {
      const fetchEvent = async () => {
        const eventDocRef = doc(db, 'events', id);
        const eventDocSnap = await getDoc(eventDocRef);
        if (eventDocSnap.exists()) {
          setEvent({ id: eventDocSnap.id, ...eventDocSnap.data() });
        } else {
          console.log('No such document!');
        }
      };
      fetchEvent();
    }
  }, [id]);

  useEffect(() => {
    if (user && id) {
      const checkRegistration = async () => {
        const registrationsRef = collection(db, 'registrations');
        const q = query(registrationsRef, where('eventId', '==', id), where('userId', '==', user.uid));
        const querySnapshot = await getDocs(q);
        setIsRegistered(!querySnapshot.empty);
      };
      checkRegistration();
    }
  }, [user, id]);

  const handleRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: 'Error', description: 'You must be logged in to register.', variant: 'destructive' });
      return;
    }
    if (!id) return;

    setIsSubmitting(true);

    try {
      const registrationsColRef = collection(db, 'registrations');
      
      await addDoc(registrationsColRef, {
        eventId: id,
        userId: user.uid,
        name,
        className,
        year,
        prn,
        registeredAt: serverTimestamp()
      });
      toast({ title: 'Success', description: 'Successfully registered for the event!' });
      setIsRegistered(true);
      navigate(`/events/${id}`); // Redirect after successful registration
    } catch (error) {
      console.error("Error adding document: ", error);
      toast({ title: 'Error', description: 'Registration failed. Please try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!event) {
    return <div>Loading event...</div>;
  }

  if (isRegistered) {
    return (
        <div className="min-h-screen flex items-center justify-center">
            <Card className="w-full max-w-md p-8">
                <CardHeader>
                    <CardTitle className="text-2xl">Registration Status</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>You are already registered for {event.name}.</p>
                </CardContent>
            </Card>
        </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md p-8">
            <CardHeader>
                <CardTitle className="text-2xl">Register for {event.name}</CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleRegistration} className="space-y-4">
                    <div>
                    <label>Name:</label>
                    <Input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>
                    <div>
                    <label>Class:</label>
                    <Input type="text" value={className} onChange={(e) => setClassName(e.target.value)} required />
                    </div>
                    <div>
                    <label>Year:</label>
                    <Input type="text" value={year} onChange={(e) => setYear(e.target.value)} required />
                    </div>
                    <div>
                    <label>PRN No:</label>
                    <Input type="text" value={prn} onChange={(e) => setPrn(e.target.value)} required />
                    </div>
                    <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? 'Submitting...' : 'Submit'}
                    </Button>
                </form>
            </CardContent>
        </Card>
    </div>
  );
}

export default RegisterPage;
