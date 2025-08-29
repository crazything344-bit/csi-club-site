'use client';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';
import { Calendar, MapPin, Users, ArrowRight, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from './ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { db, auth } from '@/firebaseConfig';
import { collection, query, getDocs, addDoc, where } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { differenceInSeconds, isPast, format } from 'date-fns';

const Events: React.FC = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const [events, setEvents] = useState<any[]>([]);
  const [user, loading] = useAuthState(auth);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [registeredEvents, setRegisteredEvents] = useState<string[]>([]);
  const [countdownTimers, setCountdownTimers] = useState<{ [key: string]: string }>({});
  const [allRegistrations, setAllRegistrations] = useState<{ [eventId: string]: any[] }>({});
  const [totalStudentRegistrations, setTotalStudentRegistrations] = useState<number>(0);

  // Fetch user role
  useEffect(() => {
    const fetchUserRole = async () => {
      if (user) {
        const userDoc = await getDocs(
          query(collection(db, 'users'), where('uid', '==', user.uid))
        );
        if (!userDoc.empty) {
          setUserRole(userDoc.docs[0].data()?.role || null);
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
          where('studentId', '==', user.uid)
        );
        const registrationSnapshot = await getDocs(registrationsQuery);
        const registeredEventIds = registrationSnapshot.docs.map(
          (doc) => doc.data().eventId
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
        setEvents(eventsList);
      }
    };

    fetchEvents();
  }, []);

  // Fetch all registrations for Admin and Teacher roles
  const fetchAllRegistrations = useCallback(async () => {
    if ((userRole === 'admin' || userRole === 'teacher') && db) {
      const registrationsCollection = collection(db, 'registrations');
      const registrationSnapshot = await getDocs(registrationsCollection);
      const registrationsList = registrationSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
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
  }, [userRole]);

  useEffect(() => {
    if (user && (userRole === 'admin' || userRole === 'teacher')) {
      fetchAllRegistrations();
    }
  }, [user, userRole, fetchAllRegistrations]);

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

  // Handle student registration
  const handleRegister = useCallback(
    async (event: any) => {
      if (!user || !db) {
        alert('Please log in to register for events.');
        return;
      }
      if (userRole !== 'student') {
        alert('Only students can register for events.');
        return;
      }
      if (
        event.registrationDeadline &&
        isPast(new Date(event.registrationDeadline.toDate()))
      ) {
        alert('Registration deadline has passed.');
        return;
      }
      if (registeredEvents.includes(event.id)) {
        alert('You are already registered for this event.');
        return;
      }

      try {
        await addDoc(collection(db, 'registrations'), {
          studentId: user.uid,
          eventId: event.id,
          registeredAt: new Date(),
        });
        setRegisteredEvents([...registeredEvents, event.id]);
        alert('Successfully registered for the event!');
      } catch (e) {
        console.error('Error adding registration: ', e);
        alert('Error registering for the event. Please try again.');
      }
    },
    [user, userRole, registeredEvents]
  );

  return (
    <section id="events" className="py-20 bg-muted/30 relative overflow-hidden">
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
            Upcoming{' '}
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Events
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
                My Registered Events
              </h3>
            </motion.div>
            {events
              .filter((event) => registeredEvents.includes(event.id))
              .map((event, index) =>
                renderEventCard(
                  event,
                  index,
                  userRole,
                  registeredEvents,
                  handleRegister,
                  countdownTimers,
                  allRegistrations,
                  isInView
                )
              )}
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

        {/* Main Event List */}
        {(userRole !== 'student' || registeredEvents.length === 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
            {events.map((event, index) =>
              renderEventCard(
                event,
                index,
                userRole,
                registeredEvents,
                handleRegister,
                countdownTimers,
                allRegistrations,
                isInView
              )
            )}
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="text-center mt-12"
        >
          <Button
            variant="outline"
            size="lg"
            className="border-primary text-primary hover:gradient-primary hover:text-primary-foreground"
          >
            View All Events
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </motion.div>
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
  handleRegister: (event: any) => Promise<void>,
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
    <Card className="gradient-card border-none card-hover group overflow-hidden h-full">
      <div className="relative overflow-hidden">
        <img
          loading="lazy"
          src={event.image || 'placeholder.jpg'}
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
            {event.status === 'upcoming' ? 'Upcoming' : 'Past Event'}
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
          {event.description}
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
            {event.attendees || 0} Expected Attendees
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
              onClick={() => handleRegister(event)}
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
          !userRole ||
          (userRole === 'student' && registeredEvents.includes(event.id))) && (
          <Button
            variant="outline"
            className="w-full border-primary text-primary hover:gradient-primary hover:text-primary-foreground group"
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
