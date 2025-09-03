'use client';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { Calendar, MapPin, Users, ArrowRight, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from './ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { db, auth } from '@/firebaseConfig';
import { collection, query, getDocs, where, doc, getDoc } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { differenceInSeconds, isPast, format } from 'date-fns';
import { getDriveDirectLink } from '@/lib/utils';
import RegistrationForm from './RegistrationForm'; // Import the new component

interface Registration {
  id: string;
  eventId: string;
  userId: string;
}

interface EventsProps {
  showAll?: boolean;
}

const Events: React.FC<EventsProps> = ({ showAll = false }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const [events, setEvents] = useState<any[]>([]);
  const [user, loading] = useAuthState(auth);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [registeredEvents, setRegisteredEvents] = useState<string[]>([]);
  const [countdownTimers, setCountdownTimers] = useState<{ [key: string]: string }>({});
  const [allRegistrations, setAllRegistrations] = useState<{ [eventId: string]: any[] }>({});
  const [totalStudentRegistrations, setTotalStudentRegistrations] = useState<number>(0);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [isRegistrationOpen, setRegistrationOpen] = useState(false);

  // Fetch user role
  useEffect(() => {
    const fetchUserRole = async () => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setUserRole(userSnap.data()?.role || null);
        }
      } else {
        setUserRole(null);
      }
    };

    if (!loading) {
      fetchUserRole();
    }
  }, [user, loading]);

  // Fetch student's registered events
  useEffect(() => {
    const fetchRegisteredEvents = async () => {
      if (user && userRole === 'student' && db) {
        const registrationsQuery = query(
          collection(db, 'registrations'),
          where('userId', '==', user.uid) // Corrected field name to userId
        );
        const registrationSnapshot = await getDocs(registrationsQuery);
        const registeredEventIds = registrationSnapshot.docs.map(
          (doc) => (doc.data() as Registration).eventId
        );
        setRegisteredEvents(registeredEventIds);
      } else {
        setRegisteredEvents([]);
      }
    };

    if (user && userRole === 'student') {
      fetchRegisteredEvents();
    } else if (!user) {
      setEvents([]);
      setCountdownTimers({});
      setAllRegistrations({});
      setTotalStudentRegistrations(0);
    }
  }, [user, userRole]);

  // Fetch events
  useEffect(() => {
    const fetchEvents = async () => {
      if (db) {
        const eventsCollection = collection(db, 'events');
        const eventSnapshot = await getDocs(eventsCollection);
        const eventsList = eventSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as any[];
        
        const sortedEvents = eventsList.sort((a, b) => {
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
      }
    };

    fetchEvents();
  }, []);

  // Fetch all registrations
  const fetchAllRegistrations = useCallback(async () => {
    if (db) {
      const registrationsCollection = collection(db, 'registrations');
      const registrationSnapshot = await getDocs(registrationsCollection);
      const registrationsList: Registration[] = registrationSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<Registration, 'id'>),
      }));

      const registrationsByEvent: { [eventId: string]: any[] } = {};
      let total = 0;

      registrationsList.forEach((reg) => {
        if (!registrationsByEvent[reg.eventId]) {
          registrationsByEvent[reg.eventId] = [];
        }
        registrationsByEvent[reg.eventId].push(reg);
        total++;
      });

      setAllRegistrations(registrationsByEvent);
      setTotalStudentRegistrations(total);
    }
  }, []);

  useEffect(() => {
    fetchAllRegistrations();
  }, [fetchAllRegistrations]);

  // Countdown timer logic
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const timers: { [key: string]: string } = {};

      events.forEach((event) => {
        if (event.registrationDeadline && !isPast(new Date(event.registrationDeadline.toDate()))) {
          const deadline = new Date(event.registrationDeadline.toDate());
          const secondsLeft = differenceInSeconds(deadline, now);

          if (secondsLeft <= 0) {
            timers[event.id] = 'Registration Closed';
          } else {
            const days = Math.floor(secondsLeft / (60 * 60 * 24));
            const hours = Math.floor((secondsLeft % (60 * 60 * 24)) / (60 * 60));
            const minutes = Math.floor((secondsLeft % (60 * 60)) / 60);
            const remainingSeconds = secondsLeft % 60;

            timers[event.id] = `${days}d ${hours}h ${minutes}m ${remainingSeconds}s`;
          }
        } else {
          timers[event.id] = 'Registration Closed';
        }
      });

      setCountdownTimers(timers);
    }, 1000);

    return () => clearInterval(interval);
  }, [events]);

  const handleRegisterClick = (event: any) => {
    if (!user) {
      alert('Please log in to register for events.');
      return;
    }
    if (userRole !== 'student') {
      alert('Only students can register for events.');
      return;
    }
    setSelectedEvent(event);
    setRegistrationOpen(true);
  };

  const handleRegistrationSuccess = (eventId: string) => {
    setRegisteredEvents([...registeredEvents, eventId]);
    alert('Successfully registered for the event!');
  };

  const eventsToShow = showAll ? events : events.slice(0, 4);
  const upcomingEvents = eventsToShow.filter(event => event.status === 'upcoming' && !registeredEvents.includes(event.id));
  const completedEvents = eventsToShow.filter(event => event.status !== 'upcoming' && !registeredEvents.includes(event.id));


  return (
    <section id="events" className="py-20 bg-muted/30 relative overflow-hidden">
      {isRegistrationOpen && selectedEvent && (
        <RegistrationForm 
          event={selectedEvent} 
          onClose={() => setRegistrationOpen(false)} 
          onRegistrationSuccess={handleRegistrationSuccess} 
        />
      )}

      {/* Background decorative elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 right-10 w-40 h-40 bg-secondary/10 rounded-full blur-3xl floating-animation" />
        <div
          className="absolute bottom-1/4 left-10 w-56 h-56 bg-primary/10 rounded-full blur-3xl floating-animation"
          style={{ animationDelay: '3s' }}
        />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 50 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-playfair font-bold text-foreground mb-6">
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Upcoming Events
            </span>
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
            Join us for exciting events, workshops, and competitions that will enhance your
            technical skills and expand your professional network.
          </p>
        </motion.div>

        {/* Student View: My Registered Events */}
        {userRole === 'student' && registeredEvents.length > 0 && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="mb-8"
            >
              <h3 className="text-2xl font-playfair font-semibold text-foreground mb-4">
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  My Registered Events
                </span>
              </h3>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
              {events
                .filter((event) => registeredEvents.includes(event.id))
                .map((event, index) =>
                  renderEventCard(
                    event,
                    index,
                    userRole,
                    registeredEvents,
                    handleRegisterClick, // Changed to handleRegisterClick
                    countdownTimers,
                    allRegistrations,
                    isInView
                  )
                )}
            </div>
          </>
        )}

        {userRole === 'admin' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-center mb-8 text-xl font-semibold text-primary"
          >
            Total Student Registrations Across All Events: {totalStudentRegistrations}
          </motion.div>
        )}

        {/* Upcoming Events List */}
        {upcomingEvents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 mt-8">
            {upcomingEvents.map((event, index) =>
              renderEventCard(
                event,
                index,
                userRole,
                registeredEvents,
                handleRegisterClick,
                countdownTimers,
                allRegistrations,
                isInView
              )
            )}
          </div>
        )}

        {/* Completed Events List */}
        {completedEvents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 mt-8">
            <h3 className="text-2xl font-playfair font-semibold text-foreground mb-4 col-span-full">
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Completed Events
              </span>
            </h3>
            {completedEvents.map((event, index) =>
              renderEventCard(
                event,
                index,
                userRole,
                registeredEvents,
                handleRegisterClick,
                countdownTimers,
                allRegistrations,
                isInView
              )
            )}
          </div>
        )}

        {!showAll && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="text-center mt-12"
          >
            <Link to="/events">
              <Button
                variant="outline"
                size="lg"
                className="border-primary text-primary hover:gradient-primary hover:text-primary-foreground"
              >
                View All Events
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
};

// Render Event Card Function
const renderEventCard = (
  event: any,
  index: number,
  userRole: string | null,
  registeredEvents: string[],
  handleRegisterClick: (event: any) => void, // Changed to handleRegisterClick
  countdownTimers: { [key: string]: string },
  allRegistrations: { [eventId: string]: any[] },
  isInView: boolean
) => (
  <motion.div
    key={event.id}
    initial={{ opacity: 0, y: 50 }}
    animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
    transition={{ duration: 0.8, delay: index * 0.2 }}
  >
    <Card className={`gradient-card border-none card-hover group overflow-hidden h-full ${event.status !== 'upcoming' ? 'bg-green-100' : ''}`}>
      <div className="relative overflow-hidden">
        <img
          loading="lazy"
          src={event.image && (event.image.startsWith('/uploads/') || event.image.startsWith('http'))
              ? event.image
              : getDriveDirectLink(event.image) || 'placeholder.svg'}
          alt={event.title}
          className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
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

      <CardHeader>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <CardTitle className="text-xl font-playfair font-semibold text-foreground group-hover:text-primary transition-colors cursor-pointer">
                {event.title}
              </CardTitle>
            </TooltipTrigger>
            <TooltipContent>
              <p>{event.flyoverDescription || 'No description available.'}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <CardDescription className="text-muted-foreground">
          {event.name}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="space-y-3 mb-6">
          <div className="flex items-center text-sm text-muted-foreground">
            <Calendar className="w-4 h-4 mr-2 text-primary" />
            {event.date && event.date.toDate
              ? format(new Date(event.date.toDate()), 'PPP')
              : 'Date not set'}
          </div>
          <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 mr-2 text-primary" />
            {event.location || 'Online'}
          </div>
          <div className="flex items-center text-sm text-muted-foreground">
            <Users className="w-4 h-4 mr-2 text-primary" />
            {event.status === 'upcoming'
              ? `${event.attendees || 0} Expected Attendees`
              : `${allRegistrations[event.id]?.length || 0} Attended`
            }
          </div>
          {event.registrationDeadline && (
            <div className="flex items-center text-sm text-muted-foreground">
              <Clock className="w-4 h-4 mr-2 text-primary" />
              Registration closes:{' '}
              {countdownTimers[event.id] ? (
                <span
                  className={
                    countdownTimers[event.id] === 'Registration Closed'
                      ? 'text-red-500 font-bold'
                      : ''
                  }
                >
                  {countdownTimers[event.id]}
                </span>
              ) : (
                'Loading...'
              )}
            </div>
          )}
        </div>

        {userRole === 'student' && registeredEvents.includes(event.id) && (
          <div className="text-sm text-green-600 font-semibold mb-4">
            You are registered for this event!
          </div>
        )}

        {userRole === 'student' &&
          event.status === 'upcoming' &&
          !registeredEvents.includes(event.id) && (
            <Button
              variant="outline"
              className="w-full border-primary text-primary hover:gradient-primary hover:text-primary-foreground group"
              onClick={() => handleRegisterClick(event)} // Changed to handleRegisterClick
              disabled={
                event.status === 'past' ||
                (event.registrationDeadline &&
                  isPast(new Date(event.registrationDeadline.toDate())))
              }
            >
              Register Now
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          )}

        {(userRole === 'admin' || userRole === 'teacher') &&
          allRegistrations[event.id]?.length > 0 && (
            <div className="mt-4">
              <h4 className="text-md font-semibold mb-2">
                Registrations: {allRegistrations[event.id]?.length || 0}
              </h4>
              <div className="max-h-24 overflow-y-auto text-sm text-muted-foreground">
                <p className="font-medium mb-1">
                  Registered Students (UIDs):
                </p>
                <ul className="list-disc list-inside">
                  {allRegistrations[event.id]?.map((reg, regIndex) => (
                    <li key={regIndex}>{reg.studentId}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

        {(userRole === 'teacher' || userRole === 'admin') &&
          (!allRegistrations[event.id] ||
            allRegistrations[event.id]?.length === 0) && (
            <div className="text-sm text-muted-foreground mt-4">
              No students registered yet.
            </div>
          )}

        {(event.status === 'past' ||
          (userRole === 'student' && registeredEvents.includes(event.id))) && (
          <Link to={`/events/${event.id}`}>
            <Button
              variant="outline"
              className="w-full border-primary text-primary hover:gradient-primary hover:text-primary-foreground group"
            >
              View Details
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        )}

        {!userRole && (
          <Button
            variant="outline"
            className="w-full border-primary text-primary hover:gradient-primary hover:text-primary-foreground group"
            onClick={() => alert('Please log in to view event details.')}
          >
            View Details
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        )}

        {(userRole === 'admin' || userRole === 'teacher') &&
          (allRegistrations[event.id]?.length > 0 ||
            event.status !== 'upcoming') && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 w-full border-primary text-primary hover:gradient-primary hover:text-primary-foreground group"
            >
              Manage Registrations
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          )}
      </CardContent>
    </Card>
  </motion.div>
);

export default Events;
