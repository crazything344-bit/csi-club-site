import React, { useState, useEffect } from 'react'; // Import useEffect
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogIn } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { auth, db } from '@/firebaseConfig'; // Import db
import { useSignInWithGoogle } from 'react-firebase-hooks/auth'; // Import the hook
import { doc, getDocs, query, collection, where, setDoc } from 'firebase/firestore'; // Import Firestore functions

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const [isLoading, setIsLoading] = useState(false); // Keep local loading state for UI
  const { toast } = useToast();

  const [signInWithGoogle, userCredential, loading, error] = useSignInWithGoogle(auth);

  // Handle loading state from the hook
  useEffect(() => {
    setIsLoading(loading);
  }, [loading]);

  // Handle errors from the hook
  useEffect(() => {
    if (error) {
      toast({
        title: "Login Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  // Handle successful sign-in
  useEffect(() => {
    if (userCredential) {
      // User successfully signed in with Google
      toast({
        title: "Login Successful!",
        description: "Welcome to CSI RSCOE Student Chapter.",
      });

      // Optional: Save user data to Firestore if they are new
      const saveUserToFirestore = async () => {
        const user = userCredential.user;
        const userRef = doc(db, "users", user.uid);
        const userDoc = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)));

        if (userDoc.empty) {
          // User does not exist in Firestore, create a new document
          await setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            role: "student", // Assign a default role, you might want a way to determine this
            createdAt: new Date(),
          });
        }
      };

      saveUserToFirestore();


      onClose(); // Close the modal after successful login
    }
  }, [userCredential, toast, onClose, db]); // Add db to dependencies


  const handleGoogleLogin = async () => {
    signInWithGoogle(); // Call the sign-in function from the hook
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="gradient-card border-none max-w-md shadow-lg bg-card rounded-lg p-6">
        <DialogHeader>
          <DialogTitle className="text-2xl font-playfair font-semibold text-foreground text-center">
            Welcome Back
          </DialogTitle> {/* Corrected closing tag */}
        </DialogHeader> {/* Corrected closing tag placement */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-6 pt-4"
        >
          <div className="text-center">
            <p className="text-muted-foreground mb-6">
              Sign in to access exclusive content and connect with our community
            </p>
          </div>

          {/* Google Login Button */}
          <Button
            onClick={handleGoogleLogin}
            disabled={isLoading} // Use the loading state from the hook
            className="w-full bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-medium py-3 px-4 rounded-lg transition-all duration-300 hover:shadow-lg flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-5 h-5 border-2 border-gray-600 border-t-transparent rounded-full mr-3"
              />
            ) : (
              <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            {isLoading ? 'Signing in...' : 'Continue with Google'}
          </Button>

          {/* Alternative Login Options */}
          <div className="space-y-3">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full border-primary text-primary hover:gradient-primary hover:text-primary-foreground flex items-center justify-center gap-2"
              disabled={isLoading}
            >
              <LogIn className="w-4 h-4 mr-2" />
              Email Login
            </Button>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            By signing in, you agree to our{' '}
            <a href="#" className="text-primary hover:underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="#" className="text-primary hover:underline">
              Privacy Policy
            </a>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};

export default LoginModal;
