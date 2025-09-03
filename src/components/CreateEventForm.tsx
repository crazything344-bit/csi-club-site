import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { useAuth } from '../auth/AuthContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { useToast } from './ui/use-toast';
import { Label } from './ui/label';
import { CalendarIcon, PlusCircle, MinusCircle } from 'lucide-react';
import { format } from 'date-fns';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn, getDriveDirectLink } from '@/lib/utils';

interface CustomField {
  id: number;
  label: string;
  type: string;
  required: boolean;
  options?: string; // Comma-separated for select types
}

const CreateEventForm = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    flyoverDescription: '',
    location: '',
    rulebookUrl: '',
    status: 'upcoming',
    attendees: 0,
    fee: 0,
    date: new Date(),
    registrationDeadline: new Date(),
  });
  const [customFields, setCustomFields] = useState<CustomField[]>([
    { id: 1, label: 'Name', type: 'text', required: true },
    { id: 2, label: 'Email', type: 'email', required: true },
    { id: 3, label: 'Department', type: 'text', required: true },
    { id: 4, label: 'Year', type: 'select', required: true, options: 'First Year,Second Year,Third Year,Fourth Year' },
    { id: 5, label: 'Roll No.', type: 'text', required: true },
    { id: 6, label: 'College Name', type: 'text', required: true, options: "JSPM'S Rajarshi Shahu collage of engineering" },
    { id: 7, label: 'Event Fee', type: 'display', required: true, options: '' }, // Added Event Fee as display type
  ]);
  const [image, setImage] = useState<File | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImage(e.target.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (date: Date | undefined, field: 'date' | 'registrationDeadline') => {
    if (date) {
      setFormData(prev => ({ ...prev, [field]: date }));
    }
  };

  const handleAddCustomField = () => {
    setCustomFields(prev => [...prev, { id: Date.now(), label: '', type: 'text', required: false, options: '' }]);
  };

  const handleRemoveCustomField = (id: number) => {
    setCustomFields(prev => prev.filter(field => field.id !== id));
  };

  const handleCustomFieldChange = (id: number, fieldName: keyof CustomField, value: any) => {
    setCustomFields(prev =>
      prev.map(field =>
        field.id === id ? { ...field, [fieldName]: value } : field
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({ title: "Error", description: "You must be logged in to create an event.", variant: "destructive" });
      return;
    }

    let imageUrl = '';
    if (image) {
      const imageData = new FormData();
      imageData.append('image', image);

      try {
        const response = await fetch('http://localhost:3001/upload', {
          method: 'POST',
          body: imageData,
        });

        if (!response.ok) {
          throw new Error('Image upload failed');
        }

        const result = await response.json();
        imageUrl = result.imageUrl;
      } catch (error) {
        toast({ title: "Error", description: "Image upload failed. Please try again.", variant: "destructive" });
        console.error(error);
        return;
      }
    }

    console.log('Custom fields before saving:', customFields);

    try {
      await addDoc(collection(db, 'events'), {
        ...formData,
        attendees: Number(formData.attendees),
        fee: Number(formData.fee),
        date: formData.date,
        registrationDeadline: formData.registrationDeadline,
        ...(imageUrl && { image: imageUrl }),
        registrationFields: customFields.map(({ id, ...rest }) => rest), // Save custom fields without the temporary ID
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
      toast({ title: "Success", description: "Event created successfully!" });
      // Clear form
      setFormData({
        name: '',
        description: '',
        flyoverDescription: '',
        location: '',
        rulebookUrl: '',
        status: 'upcoming',
        attendees: 0,
        fee: 0,
        date: new Date(),
        registrationDeadline: new Date(),
      });
      setCustomFields([]);
      setImage(null);
    } catch (err) {
      toast({ title: "Error", description: "Failed to create event. Please try again.", variant: "destructive" });
      console.error(err);
    }
  };

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Event Name</Label>
            <Input id="name" name="name" value={formData.name} onChange={handleChange} placeholder="Event Name" required />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" value={formData.description} onChange={handleChange} placeholder="Event Description" required />
          </div>
          <div>
            <Label htmlFor="flyoverDescription">Flyover Description</Label>
            <Input id="flyoverDescription" name="flyoverDescription" value={formData.flyoverDescription} onChange={handleChange} placeholder="Flyover Description" />
          </div>
          <div>
            <Label htmlFor="location">Location</Label>
            <Input id="location" name="location" value={formData.location} onChange={handleChange} placeholder="Location" required />
          </div>
          <div>
            <Label htmlFor="image">Event Image</Label>
            <Input id="image" name="image" type="file" onChange={handleImageChange} />
          </div>
          <div>
            <Label htmlFor="rulebookUrl">Rulebook URL</Label>
            <Input id="rulebookUrl" name="rulebookUrl" value={formData.rulebookUrl} onChange={handleChange} placeholder="Rulebook URL" />
          </div>
          <div className="flex gap-4">
            <div className="w-1/2">
              <Label htmlFor="attendees">Expected Attendees</Label>
              <Input id="attendees" name="attendees" type="number" value={formData.attendees} onChange={handleChange} placeholder="Expected Attendees" />
            </div>
            <div className="w-1/2">
              <Label htmlFor="fee">Event Fee</Label>
              <Input id="fee" name="fee" type="number" value={formData.fee} onChange={handleChange} placeholder="Event Fee" />
            </div>
          </div>
          <div className="flex gap-4">
            <div className="w-1/2">
              <Label htmlFor="date">Event Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !formData.date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.date ? format(formData.date, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.date}
                    onSelect={(date) => handleDateChange(date, 'date')}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="w-1/2">
              <Label htmlFor="registrationDeadline">Registration Deadline</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !formData.registrationDeadline && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.registrationDeadline ? format(formData.registrationDeadline, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.registrationDeadline}
                    onSelect={(date) => handleDateChange(date, 'registrationDeadline')}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div>
            <Label htmlFor="status">Status</Label>
            <select id="status" name="status" value={formData.status} onChange={handleChange} className="w-full p-2 border rounded bg-gray-800 text-white">
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Custom Fields Section */}
          <div className="space-y-2">
            <h4 className="text-lg font-semibold">Custom Registration Fields</h4>
            {customFields.map((field, index) => (
              <div key={field.id} className="flex items-end gap-2 border p-2 rounded">
                <div className="flex-grow space-y-1">
                  <Label htmlFor={`custom-label-${field.id}`}>Field Label</Label>
                  <Input
                    id={`custom-label-${field.id}`}
                    value={field.label}
                    onChange={(e) => handleCustomFieldChange(field.id, 'label', e.target.value)}
                    placeholder="e.g., College Name"
                  />
                </div>
                <div className="flex-grow space-y-1">
                  <Label htmlFor={`custom-type-${field.id}`}>Field Type</Label>
                  <select
                    id={`custom-type-${field.id}`}
                    value={field.type}
                    onChange={(e) => handleCustomFieldChange(field.id, 'type', e.target.value)}
                    className="w-full p-2 border rounded bg-gray-800 text-white"
                  >
                    <option value="text">Text</option>
                    <option value="email">Email</option>
                    <option value="number">Number</option>
                    <option value="textarea">Textarea</option>
                    <option value="select">Select</option>
                    <option value="display">Display (Read-only)</option> {/* Added display type */}
                  </select>
                </div>
                {field.type === 'select' && (
                  <div className="flex-grow space-y-1">
                    <Label htmlFor={`custom-options-${field.id}`}>Options (comma-separated)</Label>
                    <Input
                      id={`custom-options-${field.id}`}
                      value={field.options}
                      onChange={(e) => handleCustomFieldChange(field.id, 'options', e.target.value)}
                      placeholder="Option1, Option2"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <Label htmlFor={`custom-required-${field.id}`}>Required</Label>
                  <Input
                    id={`custom-required-${field.id}`}
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) => handleCustomFieldChange(field.id, 'required', e.target.checked)}
                    className="w-auto h-auto"
                  />
                </div>
                <Button type="button" variant="destructive" size="icon" onClick={() => handleRemoveCustomField(field.id)}>
                  <MinusCircle className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={handleAddCustomField}>
              <PlusCircle className="h-4 w-4 mr-2" /> Add Custom Field
            </Button>
          </div>

          <Button type="submit">Create Event</Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default CreateEventForm;