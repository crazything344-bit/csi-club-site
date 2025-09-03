
import React, { useState } from 'react';
import { useCreateUserWithEmailAndPassword, useSignInWithEmailAndPassword } from 'react-firebase-hooks/auth';
import { auth, db } from '../firebaseConfig';
import { doc, setDoc } from 'firebase/firestore';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useToast } from './ui/use-toast';

interface EmailAuthProps {
  onClose: () => void;
}

const EmailAuth: React.FC<EmailAuthProps> = ({ onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [
    createUserWithEmailAndPassword,
    createUser,
    createLoading,
    createError,
  ] = useCreateUserWithEmailAndPassword(auth);
  const [
    signInWithEmailAndPassword,
    signInUser,
    signInLoading,
    signInError,
  ] = useSignInWithEmailAndPassword(auth);
  const { toast } = useToast();

  const handleAuth = async () => {
    if (isLogin) {
      const res = await signInWithEmailAndPassword(email, password);
      if (res) {
        toast({ title: 'Logged in successfully!' });
        onClose();
      }
    } else {
      const res = await createUserWithEmailAndPassword(email, password);
      if (res) {
        const userRef = doc(db, 'users', res.user.uid);
        await setDoc(userRef, {
          uid: res.user.uid,
          email: res.user.email,
          role: 'student',
          createdAt: new Date(),
        });
        toast({ title: 'Registered successfully!' });
        onClose();
      }
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">{isLogin ? 'Login' : 'Register'} with Email</h2>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
      </div>
      <Button onClick={handleAuth} disabled={createLoading || signInLoading} className="w-full">
        {isLogin ? 'Login' : 'Register'}
      </Button>
      <Button variant="link" onClick={() => setIsLogin(!isLogin)} className="w-full">
        {isLogin ? 'Need an account? Register' : 'Already have an account? Login'}
      </Button>
      {(createError || signInError) && (
        <p className="text-red-500 text-sm text-center">
          {createError?.message || signInError?.message}
        </p>
      )}
    </div>
  );
};

export default EmailAuth;
