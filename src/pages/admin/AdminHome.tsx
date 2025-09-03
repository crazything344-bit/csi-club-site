import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight } from 'lucide-react';

const AdminHome = () => {
  return (
    <div className="bg-background text-foreground min-h-screen p-8">
      <header className="mb-12">
        <h1 className="text-5xl font-playfair font-bold mb-2">
          <span className="bg-gradient-to-r from-white via-blue-400 to-green-400 text-transparent bg-clip-text">
            Admin Home
          </span>
        </h1>
        <p className="text-muted-foreground text-lg">
          Welcome to the admin dashboard. Select an option below to manage your application.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8">
        <Card className="bg-card shadow-lg rounded-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-playfair">Manage Events</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Link to="/admin-dashboard/events/create">
              <Button className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 rounded-lg transition-transform transform hover:scale-105">
                Create New Event <ArrowRight className="ml-2" />
              </Button>
            </Link>
            <Link to="/admin-dashboard/events/list">
              <Button className="w-full" variant="outline">
                Event List
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>


    </div>
  );
};

export default AdminHome;
