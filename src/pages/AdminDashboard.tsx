import React, { useEffect, useState } from 'react';
import { db, auth } from '@/firebaseConfig';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';

const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [user, loading, error] = useAuthState(auth);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  useEffect(() => {
    // Fetch all users
    const fetchUsers = async () => {
      setLoadingUsers(true); // Set loading state before fetching
      const usersCollection = collection(db, 'users');
      const userSnapshot = await getDocs(usersCollection);
      const usersList = userSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      setUsers(usersList);
      setLoadingUsers(false); // Clear loading state after fetching
    };
    if (user) {
      const fetchUsers = async () => {
        const usersCollection = collection(db, 'users');
        const userSnapshot = await getDocs(usersCollection);
        const usersList = userSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
        setUsers(usersList);
        setLoadingUsers(false);
      };
      // Fetch user role based on logged-in user UID
      const fetchUserRole = async () => {
        if (!user) return; // Ensure user is available
        const userDocRef = doc(db, 'users', user.uid);
        const userDocSnap = await getDocs(collection(db, 'users')); // Fetch all docs to find the user by ID
         userDocSnap.forEach(doc => {
           if (doc.id === user.uid) {
             setIsAdmin(doc.data().role === 'admin');
           }
         });
      };
      fetchUserRole();
      fetchUsers();
    } else if (!loading) {
      setIsAdmin(false); // Not logged in, not admin
      setLoadingUsers(false);
    }
  }, [user, loading]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdatingUserId(userId);
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        role: newRole,
      });
      // Update the local state to reflect the change
      setUsers(prevUsers =>
        prevUsers.map(u => u.id === userId ? { ...u, role: newRole } : u)
      );
      console.log(`Role for user ${userId} updated to ${newRole}`);
    } catch (err) {
      console.error('Error updating user role:', err);
    } finally {
      setUpdatingUserId(null);
    }
  };

  if (loading || loadingUsers) {
    return <div className="container mx-auto px-4 py-8">Loading...</div>;
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-8 text-center text-red-500">
        Access Denied. You must be an admin to view this page.
      </div>
    );
  }

  if (users.length === 0 && !loadingUsers) {
      return <div className="container mx-auto px-4 py-8">No users found.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      <h2 className="text-xl font-semibold mb-4">All Users</h2>
      <ul>
        {users.map((u) => (
          <li key={u.id} className="mb-2 p-3 border rounded">
            <strong>Email:</strong> {u.email} - <strong>Role:</strong> {u.role}
            <div className="ml-4 inline-flex space-x-2">
              {['student', 'teacher', 'admin'].map(roleOption => (
                <button
                  key={roleOption}
                  onClick={() => handleRoleChange(u.id, roleOption)}
                  disabled={u.role === roleOption || updatingUserId === u.id}
                  className={`px-2 py-1 text-sm rounded ${u.role === roleOption ? 'bg-gray-300' : 'bg-blue-500 text-white'} disabled:opacity-50`}
                >
                  {updatingUserId === u.id ? 'Updating...' : roleOption.charAt(0).toUpperCase() + roleOption.slice(1)}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AdminDashboard;