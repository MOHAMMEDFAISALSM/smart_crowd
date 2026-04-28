import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { doc, onSnapshot, setDoc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';

export interface UserProfile {
  email: string;
  points: number;
  rank: string;
  reportsCount: number;
  lastActive: any;
}

const RANKS = [
  { name: 'City Observer', minPoints: 0 },
  { name: 'Node Sentry', minPoints: 100 },
  { name: 'Grid Warden', minPoints: 500 },
  { name: 'Traffic Architect', minPoints: 2000 },
  { name: 'Guardian of Chennai', minPoints: 5000 },
];

export function useReputation(user: any) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        // Initialize profile
        const initialProfile: UserProfile = {
          email: user.email || 'Anonymous',
          points: 0,
          rank: 'City Observer',
          reportsCount: 0,
          lastActive: serverTimestamp()
        };
        setDoc(userRef, initialProfile).catch(e => handleFirestoreError(e, OperationType.CREATE, `users/${user.uid}`));
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    return () => unsubscribe();
  }, [user]);

  const awardPoints = async (points: number, isReport: boolean = false) => {
    if (!user || !profile) return;

    const userRef = doc(db, 'users', user.uid);
    const newPoints = profile.points + points;
    const newRank = RANKS.reduce((prev, curr) => (newPoints >= curr.minPoints ? curr.name : prev), RANKS[0].name);

    try {
      await updateDoc(userRef, {
        points: increment(points),
        reportsCount: isReport ? increment(1) : increment(0),
        rank: newRank,
        lastActive: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return { profile, awardPoints, loading };
}
