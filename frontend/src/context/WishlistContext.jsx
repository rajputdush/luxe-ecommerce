import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [wishlistCount, setWishlistCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Fetch wishlisted IDs when authenticated
  const fetchWishlistIds = useCallback(async () => {
    if (!user) {
      setWishlistIds(new Set());
      setWishlistCount(0);
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.get('/wishlist/ids');
      if (Array.isArray(data)) {
        setWishlistIds(new Set(data));
        setWishlistCount(data.length);
      }
    } catch (err) {
      console.warn('Failed to fetch wishlist IDs:', err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWishlistIds();
  }, [fetchWishlistIds]);

  const isWishlisted = useCallback(
    (productId) => {
      if (!productId) return false;
      return wishlistIds.has(productId);
    },
    [wishlistIds]
  );

  const toggleWishlist = async (productId, variantId = null) => {
    if (!user) {
      toast.error('Please sign in to save items to your wishlist', {
        icon: '🔒',
        duration: 3500,
      });
      return false;
    }

    if (!productId) return false;

    const alreadyIn = wishlistIds.has(productId);

    // Optimistic UI update
    setWishlistIds((prev) => {
      const next = new Set(prev);
      if (alreadyIn) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
    setWishlistCount((prev) => (alreadyIn ? Math.max(0, prev - 1) : prev + 1));

    try {
      const { data } = await api.post('/wishlist/toggle', {
        productId,
        variantId,
      });

      if (data.wishlisted) {
        toast.success(data.message || 'Saved to your luxury wishlist!', {
          icon: '❤️',
        });
      } else {
        toast(data.message || 'Removed from wishlist', {
          icon: '🤍',
        });
      }

      if (typeof data.count === 'number') {
        setWishlistCount(data.count);
      }

      return data.wishlisted;
    } catch (err) {
      // Revert optimistic update on failure
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (alreadyIn) {
          next.add(productId);
        } else {
          next.delete(productId);
        }
        return next;
      });
      setWishlistCount((prev) => (alreadyIn ? prev + 1 : Math.max(0, prev - 1)));

      toast.error(err.response?.data?.message || 'Could not update wishlist');
      return alreadyIn;
    }
  };

  const removeFromWishlist = async (productId) => {
    if (!productId) return;

    setWishlistIds((prev) => {
      const next = new Set(prev);
      next.delete(productId);
      return next;
    });
    setWishlistCount((prev) => Math.max(0, prev - 1));

    try {
      const { data } = await api.delete(`/wishlist/${productId}`);
      if (typeof data.count === 'number') {
        setWishlistCount(data.count);
      }
      toast('Item removed from your wishlist', { icon: '🤍' });
    } catch (err) {
      fetchWishlistIds(); // Refetch on error
      toast.error(err.response?.data?.message || 'Could not remove item');
    }
  };

  const clearWishlist = async () => {
    setWishlistIds(new Set());
    setWishlistCount(0);

    if (!user) return;

    try {
      await api.delete('/wishlist');
      toast.success('Your wishlist has been cleared');
    } catch (err) {
      fetchWishlistIds();
      toast.error(err.response?.data?.message || 'Failed to clear wishlist');
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        refreshWishlist: fetchWishlistIds,
        loading,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
};
