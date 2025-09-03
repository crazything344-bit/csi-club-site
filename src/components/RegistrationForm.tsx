import { useState, useEffect } from 'react';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { useAuth } from '../auth/AuthContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { useToast } from './ui/use-toast';

// Define the type for custom fields
interface CustomField {
  label: string;
  type: string;
  required: boolean;
  options?: string; // Comma-separated for select types
}

// Define the type for the event prop
interface Event {
  id: string;
  name: string; // Changed from title to name
  fee: number;
  registrationFields?: CustomField[]; // Optional custom fields
}

// Define the type for the component props
interface RegistrationFormProps {
  event: Event;
  onClose: () => void;
  onRegistrationSuccess: (eventId: string) => void;
}

const RegistrationForm = ({ event, onClose, onRegistrationSuccess }: RegistrationFormProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [formData, setFormData] = useState<any>({
    // Initialize with default fixed fields if any, or leave empty for dynamic
  });
  const [error, setError] = useState('');

  const isTestMode = true; // Moved here

  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const userData = userSnap.data();
          setFormData(prev => ({
            ...prev,
            'Name': userData.name || '',
            'Email': userData.email || '',
            'College Name': "JSPM'S Rajarshi Shahu collage of engineering", // Autofill college name
          }));
        }
      }
    };

    // Initialize formData with default values for dynamic fields
    const initialData: any = {};
    event.registrationFields?.forEach(field => {
      initialData[field.label] = ''; // Use label as key for simplicity
    });
    // Add Event Fee to initialData
    initialData['Event Fee'] = event.fee; // Autofill Event Fee
    console.log('Event fee from event prop:', event.fee); // Log event.fee
    console.log('Initial data for Event Fee:', initialData['Event Fee']); // Log initialData['Event Fee']

    setFormData(prev => ({ ...prev, ...initialData })); // Merge with existing formData

    fetchUserData();
  }, [event, user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handlePayment = async () => {
    if (!user) {
      setError('You must be logged in to register.');
      return;
    }

    // Basic validation for required fields
    const missingRequiredFields = event.registrationFields?.some(field => field.required && !formData[field.label]);
    if (missingRequiredFields) {
      toast({ title: "Error", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }

    // Bypass Razorpay if event fee is 0 or in test mode
    if (event.fee === 0 || isTestMode) {
      try {
        await addDoc(collection(db, 'registrations'), {
          eventId: event.id,
          userId: user.uid,
          ...formData, // Save all form data, including dynamic fields
          paymentId: 'TEST_PAYMENT_ID', // Placeholder for test mode
          paymentStatus: 'success',
          registeredAt: new Date(),
          paymentFees: event.fee, // Add paymentFees field
        });
        onRegistrationSuccess(event.id);
        onClose();
        toast({ title: "Success", description: "Registration successful (test mode)!" });
      } catch (err) {
        setError('Failed to save registration in test mode. Please contact support.');
        console.error(err);
        toast({ title: "Error", description: "Failed to save registration in test mode.", variant: "destructive" });
      }
      return;
    }

    const razorpayOptions = {
      key: 'YOUR_RAZORPAY_KEY_ID', // Replace with your Razorpay Key ID
      amount: event.fee * 100, // Amount in paise
      currency: 'INR',
      name: event.name,
      description: `Registration for ${event.name}`,
      handler: async (response: any) => {
        try {
          await addDoc(collection(db, 'registrations'), {
            eventId: event.id,
            userId: user.uid,
            ...formData,
            paymentId: response.razorpay_payment_id,
            paymentStatus: 'success',
            registeredAt: new Date(),
            paymentFees: event.fee, // Add paymentFees field
          });
          onRegistrationSuccess(event.id);
          onClose();
          toast({ title: "Success", description: "Successfully registered for the event!" });
        } catch (err) {
          setError('Failed to save registration. Please contact support.');
          console.error(err);
          toast({ title: "Error", description: "Failed to save registration.", variant: "destructive" });
        }
      },
      prefill: {
        name: formData.Name || '',
        email: formData.Email || '',
      },
      theme: {
        color: '#3399cc'
      }
    };

    const rzp = new (window as any).Razorpay(razorpayOptions);
    rzp.open();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    handlePayment();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h2>Register for {event.name}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {event.registrationFields?.map((field, index) => (
            <div key={index}>
              <Label htmlFor={field.label}>{field.label} {field.required && <span className="text-red-500">*</span>}</Label>
              {field.type === 'select' ? (
                <select
                  id={field.label}
                  name={field.label}
                  value={formData[field.label] || ''}
                  onChange={handleChange}
                  required={field.required}
                  className="w-full p-2 border rounded bg-gray-800 !important text-white !important opacity-100" // Added !important styling
                >
                  <option value="">Year of Study</option> {/* Changed placeholder */}
                  {field.options?.split(',').map((option, optIndex) => (
                    <option key={optIndex} value={option.trim()}>{option.trim()}</option>
                  ))}
                </select>
              ) : field.type === 'textarea' ? (
                <Textarea
                  id={field.label}
                  name={field.label}
                  value={formData[field.label] || ''}
                  onChange={handleChange}
                  placeholder={field.label}
                  required={field.required}
                />
              ) : field.type === 'display' ? ( // New case for display type
                <Input
                  id={field.label}
                  name={field.label}
                  type="text" // Render as text input
                  value={formData[field.label] !== undefined ? `Rs ${formData[field.label].toString()}` : ''}
                  readOnly // Make it read-only
                  className="w-full p-2 border rounded bg-gray-800 !important text-white !important opacity-50" // Added opacity-50
                />
              ) : (
                <Input
                  id={field.label}
                  name={field.label}
                  type={field.type}
                  value={formData[field.label] || ''}
                  onChange={handleChange}
                  placeholder={field.label}
                  required={field.required}
                />
              )}
            </div>
          ))}

          <Button type="submit">
            {isTestMode ? "Register" : (event.fee > 0 ? `Pay ₹${event.fee}` : 'Register (Free)')}
          </Button>
          <Button type="button" onClick={onClose} variant="outline">Cancel</Button>
          {error && <p style={{ color: 'red' }}>{error}</p>}
        </form>
      </div>
    </div>
  );
};

export default RegistrationForm;