import { NavLink } from 'react-router-dom';
import { Home, Calendar, Users, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

const Sidebar = () => {
  const navLinkClass = (isActive: boolean) =>
    cn(
      'flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors',
      isActive
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    );

  return (
    <aside className="w-64 bg-card p-4 border-r">
      <div className="flex items-center mb-8">
        <h1 className="text-2xl font-playfair font-bold">Admin</h1>
      </div>
      <nav className="space-y-2">
        <NavLink to="/admin-dashboard" end className={({ isActive }) => navLinkClass(isActive)}>
          <Home className="mr-3 h-5 w-5" />
          Home
        </NavLink>
        <NavLink to="/admin-dashboard/events" className={({ isActive }) => navLinkClass(isActive)}>
          <Calendar className="mr-3 h-5 w-5" />
          Manage Events
        </NavLink>
        <NavLink to="/admin-dashboard/users" className={({ isActive }) => navLinkClass(isActive)}>
          <Users className="mr-3 h-5 w-5" />
          Manage Users
        </NavLink>
        <NavLink to="/admin-dashboard/registrations" className={({ isActive }) => navLinkClass(isActive)}>
          <FileText className="mr-3 h-5 w-5" />
          View Registrations
        </NavLink>
      </nav>
    </aside>
  );
};

export default Sidebar;