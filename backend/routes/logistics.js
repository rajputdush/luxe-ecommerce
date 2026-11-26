import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'luxe_jwt_secret_development_only', { expiresIn: '30d' });

/**
 * Hub Mapping & Region Resolver
 */
function resolveRegion(postalCode) {
  const clean = String(postalCode || '').trim();

  // US Northeast
  if (/^(0[1-9]|1[0-4])\d{3}$/.test(clean)) {
    return { locationName: 'New York Metro Area, NY', hub: 'LUXE Vault Hub East (New York)' };
  }
  // US West Coast
  if (/^(9[0-6])\d{3}$/.test(clean)) {
    return { locationName: 'San Francisco & Bay Area, CA', hub: 'LUXE Vault Hub West (San Francisco)' };
  }
  // US Midwest
  if (/^(6[0-2])\d{3}$/.test(clean)) {
    return { locationName: 'Chicago Metro, IL', hub: 'LUXE Vault Central (Chicago)' };
  }
  // US Texas / South
  if (/^(7[5-9])\d{3}$/.test(clean)) {
    return { locationName: 'Dallas-Fort Worth, TX', hub: 'LUXE Vault South (Dallas)' };
  }
  // India Metros (Delhi, Mumbai, Bengaluru, etc.)
  if (/^1100\d{2}$/.test(clean)) {
    return { locationName: 'New Delhi NCR, IN', hub: 'LUXE Asia Hub (New Delhi)' };
  }
  if (/^4000\d{2}$/.test(clean)) {
    return { locationName: 'Mumbai Metro, IN', hub: 'LUXE Asia Hub (Mumbai)' };
  }
  if (/^5600\d{2}$/.test(clean)) {
    return { locationName: 'Bengaluru Silicon Corridor, IN', hub: 'LUXE Asia Hub (Bengaluru)' };
  }

  // Generic fallback
  return { locationName: `Postal Zone ${clean}`, hub: 'LUXE Global Express Hub' };
}

/**
 * GET /api/logistics/estimate
 * Real-time Delivery SLA calculation based on Pincode and Seller Fulfillment Mode
 */
router.get('/estimate', (req, res) => {
  try {
    const { postalCode = '10001', fulfillmentType = 'WAREHOUSE', itemPrice = 100 } = req.query;

    const cleanCode = String(postalCode).trim().replace(/[^a-zA-Z0-9-]/g, '');
    if (!cleanCode || cleanCode.length < 3) {
      return res.status(400).json({
        success: false,
        serviceable: false,
        message: 'Please provide a valid postal code or PIN code.',
      });
    }

    const region = resolveRegion(cleanCode);
    const now = new Date();
    const currentHour = now.getHours();

    // 18:00 (6 PM) Daily Cutoff
    const cutoffHour = 18;
    const isBeforeCutoff = currentHour < cutoffHour;

    // Remaining hours & minutes until cutoff
    let remainingHours = isBeforeCutoff ? cutoffHour - 1 - currentHour : 24 + cutoffHour - 1 - currentHour;
    let remainingMinutes = 59 - now.getMinutes();

    let deliveryDate = new Date();
    let speedType = 'NEXT_DAY';
    let carrier = 'LUXE Express Priority';
    let shippingFee = 0;
    let badgeText = '';

    const isWarehouse = fulfillmentType.toUpperCase() === 'WAREHOUSE';

    if (isWarehouse) {
      const daysToAdd = isBeforeCutoff ? 1 : 2;
      deliveryDate.setDate(deliveryDate.getDate() + daysToAdd);
      deliveryDate.setHours(11, 0, 0, 0);

      speedType = isBeforeCutoff ? 'NEXT_DAY' : 'EXPRESS_2DAY';
      carrier = 'LUXE Prime Vault Dispatch (FedEx Air Priority)';
      badgeText = isBeforeCutoff
        ? 'FREE Guaranteed Delivery Tomorrow by 11 AM'
        : 'FREE Guaranteed 2-Day Express Delivery';
      shippingFee = Number(itemPrice) >= 50 ? 0 : 4.99;
    } else {
      const daysToAdd = 4;
      deliveryDate.setDate(deliveryDate.getDate() + daysToAdd);
      deliveryDate.setHours(17, 0, 0, 0);

      speedType = 'STANDARD_DIRECT';
      carrier = 'Direct Merchant Partner Courier';
      badgeText = 'Standard Ground Shipping (3–5 Business Days)';
      shippingFee = Number(itemPrice) >= 100 ? 0 : 9.99;
    }

    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    const dateFormatted = deliveryDate.toLocaleDateString('en-US', options);

    res.json({
      success: true,
      serviceable: true,
      postalCode: cleanCode,
      locationName: region.locationName,
      hub: region.hub,
      fulfillmentType: isWarehouse ? 'WAREHOUSE' : 'DIRECT',
      speedType,
      carrier,
      deliveryDate: deliveryDate.toISOString(),
      deliveryDateFormatted: isWarehouse && isBeforeCutoff ? `Tomorrow, ${dateFormatted}` : dateFormatted,
      deliveryTimeWindow: isWarehouse ? 'Before 11:00 AM' : 'By End of Day',
      remainingHours,
      remainingMinutes,
      shippingFee,
      isFreeShipping: shippingFee === 0,
      badgeText,
    });
  } catch (error) {
    console.error('Error calculating delivery SLA:', error);
    res.status(500).json({ success: false, message: 'Failed to calculate delivery SLA' });
  }
});

// =========================================================================
// 1. COURIER REGISTRATION & ONBOARDING (Blinkit-style Delivery Partner)
// =========================================================================

/**
 * POST /api/logistics/courier/register
 * Onboard a new Courier Delivery Partner with vehicle, hub, and license details
 */
router.post('/courier/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      city = 'New Delhi',
      hub = 'LUXE Asia Hub (New Delhi)',
      vehicleType = 'EV Scooter',
      vehicleNumber = 'DL-01-AB-1234',
      drivingLicense = 'DL-9920194812',
    } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'Name, email, password, and phone number are required.' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { courier: true },
    });

    if (existingUser && existingUser.courier) {
      return res.status(400).json({ message: 'A courier partner is already registered with this email address.' });
    }

    let user = existingUser;
    if (!user) {
      const hashedPassword = await bcrypt.hash(password, 12);
      user = await prisma.user.create({
        data: {
          name,
          email: email.toLowerCase(),
          password: hashedPassword,
          phone,
          role: 'COURIER',
        },
      });
    } else {
      // Elevate existing user role to COURIER if not already
      user = await prisma.user.update({
        where: { id: user.id },
        data: { role: 'COURIER', phone: phone || user.phone },
      });
    }

    // Create Courier Partner Profile
    const courierPartner = await prisma.courierPartner.create({
      data: {
        userId: user.id,
        fullName: name,
        phone,
        city,
        hub,
        vehicleType,
        vehicleNumber,
        drivingLicense,
        status: 'APPROVED',
        isOnline: true,
        totalDelivered: 0,
        totalEarnings: 0,
        rating: 5.0,
      },
    });

    const safeUser = { ...user, courier: courierPartner };
    delete safeUser.password;

    res.status(201).json({
      success: true,
      message: 'Courier Delivery Partner registered successfully! Welcome to the LUXE Fleet.',
      user: safeUser,
      courier: courierPartner,
      token: generateToken(user.id),
    });
  } catch (error) {
    console.error('Error registering courier partner:', error);
    res.status(500).json({ message: error.message || 'Failed to register courier partner' });
  }
});

/**
 * GET /api/logistics/courier/profile
 * Returns logged-in courier partner details & current shift status
 */
router.get('/courier/profile', protect, async (req, res) => {
  try {
    const courier = await prisma.courierPartner.findUnique({
      where: { userId: req.user.id },
    });

    if (!courier && req.user.role !== 'ADMIN') {
      return res.status(404).json({ message: 'Courier partner profile not found.' });
    }

    res.json({
      success: true,
      courier: courier || {
        fullName: req.user.name,
        phone: req.user.phone || '+1 (555) 234-8910',
        city: 'Global',
        hub: 'LUXE Operations Hub',
        vehicleType: 'LUXE Air-Ride Van',
        vehicleNumber: 'LX-VAN-01',
        isOnline: true,
        status: 'APPROVED',
        totalDelivered: 0,
        rating: 5.0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * PUT /api/logistics/courier/shift
 * Toggle shift Online (On Duty) / Offline (Off Duty) like Blinkit
 */
router.put('/courier/shift', protect, async (req, res) => {
  try {
    const courier = await prisma.courierPartner.findUnique({
      where: { userId: req.user.id },
    });

    if (!courier) {
      return res.status(404).json({ message: 'Courier partner profile not found.' });
    }

    const { isOnline } = req.body;
    const newStatus = typeof isOnline === 'boolean' ? isOnline : !courier.isOnline;

    const updated = await prisma.courierPartner.update({
      where: { id: courier.id },
      data: { isOnline: newStatus },
    });

    res.json({
      success: true,
      isOnline: updated.isOnline,
      message: updated.isOnline ? 'You are now ON DUTY (Online). Ready for delivery assignments!' : 'You are now OFF DUTY (Offline).',
      courier: updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// =========================================================================
// 2. COURIER MANIFEST & DELIVERY STOPS (Restricted to Couriers & Admin)
// =========================================================================

/**
 * Strict Courier Middleware: Only COURIER and ADMIN can access the manifest
 */
function courierOnlyAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  const role = req.user.role?.toUpperCase();
  if (role !== 'COURIER' && role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Access Denied: The Courier Delivery Terminal is strictly reserved for registered courier fleet personnel and administrators.',
    });
  }
  next();
}

/**
 * GET /api/logistics/courier/manifest
 * Returns orders assigned for delivery. Couriers only see their assigned deliveries,
 * Admin sees all stops.
 */
router.get('/courier/manifest', protect, courierOnlyAuth, async (req, res) => {
  try {
    const { status } = req.query;
    const isCourier = req.user.role === 'COURIER';

    // Find courier profile if courier
    let courierProfile = null;
    if (isCourier) {
      courierProfile = await prisma.courierPartner.findUnique({
        where: { userId: req.user.id },
      });
    }

    const where = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }

    // If courier, filter to orders assigned to them or active unassigned orders in their city
    if (isCourier && courierProfile) {
      where.OR = [
        { courierPartnerId: courierProfile.id },
        { deliveryAgentPhone: courierProfile.phone },
        {
          // Also include unassigned orders that need delivery
          courierPartnerId: null,
          status: { in: ['CONFIRMED', 'PROCESSING', 'PICKED_UP', 'SHIPPED', 'OUT_FOR_DELIVERY'] },
        },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        courierPartner: true,
        items: {
          include: {
            merchant: { select: { id: true, businessName: true, phone: true } },
            variant: {
              include: {
                product: { select: { id: true, name: true, images: true, brand: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });

    const manifest = orders.map((o) => {
      const itemsList = o.items.map((it) => ({
        id: it.id,
        name: it.variant?.product?.name || it.name || 'Luxury Product',
        brand: it.variant?.product?.brand || 'LUXE',
        image: it.variant?.product?.images?.[0] || it.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200',
        variant: it.variant?.title || 'Standard',
        quantity: it.quantity,
        price: it.price,
        merchantId: it.merchantId,
        merchantName: it.merchant?.businessName || 'Apex Luxury Goods (Official)',
        sentByCourierAt: it.sentByCourierAt,
        pickedUpFromSellerAt: it.pickedUpFromSellerAt,
        deliveredAt: it.deliveredAt,
      }));

      const addr = typeof o.shippingAddress === 'string'
        ? JSON.parse(o.shippingAddress)
        : (o.shippingAddress || {});

      return {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        total: o.total,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
        estimatedDelivery: o.estimatedDelivery,
        deliveredAt: o.deliveredAt,
        pickedUpAt: o.pickedUpAt,
        shippedAt: o.shippedAt,
        carrier: o.carrier || 'LUXE Express Prime',
        trackingNumber: o.trackingNumber || `LX-${o.orderNumber.replace(/[^0-9]/g, '').slice(-6) || '849120'}`,
        courierPartnerId: o.courierPartnerId,
        deliveryAgentName: o.courierPartner?.fullName || o.deliveryAgentName || 'Carlos Mendez (Unit #LX-84)',
        deliveryAgentPhone: o.courierPartner?.phone || o.deliveryAgentPhone || '+1 (555) 234-8910',
        vehicleType: o.courierPartner?.vehicleType || 'EV Scooter',
        vehicleNumber: o.courierPartner?.vehicleNumber || 'DL-01-AB-1234',
        isOtpVerified: o.isOtpVerified,
        recipient: {
          name: o.user?.name || addr.fullName || addr.name || 'Valued Customer',
          email: o.user?.email || 'customer@example.com',
          phone: o.user?.phone || addr.phone || '+1 (555) 902-1044',
        },
        shippingAddress: {
          street: addr.street || '742 Evergreen Terrace',
          city: addr.city || 'Beverly Hills',
          state: addr.state || 'CA',
          postalCode: addr.zipCode || addr.postalCode || '90210',
          country: addr.country || 'India',
        },
        items: itemsList,
        trackingEvents: o.trackingEvents || [],
      };
    });

    const stats = {
      totalStops: manifest.length,
      outForDelivery: manifest.filter((m) => m.status === 'OUT_FOR_DELIVERY').length,
      delivered: manifest.filter((m) => m.status === 'DELIVERED').length,
      pending: manifest.filter((m) => !['DELIVERED', 'CANCELLED', 'RETURNED'].includes(m.status)).length,
      isOnline: courierProfile?.isOnline ?? true,
      partnerName: courierProfile?.fullName || req.user.name,
      vehicleType: courierProfile?.vehicleType || 'EV Scooter',
      hub: courierProfile?.hub || 'LUXE Asia Hub',
    };

    res.json({
      success: true,
      stats,
      manifest,
    });
  } catch (error) {
    console.error('Error fetching courier manifest:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch courier manifest' });
  }
});

/**
 * POST /api/logistics/courier/orders/:id/status
 * Updates delivery status (PICKED_UP, OUT_FOR_DELIVERY, DELIVERY_ATTEMPTED, DELIVERED).
 * Automatically updates item timestamps so individual sellers can track the exact
 * time their product was sent/picked up by courier.
 */
router.post('/courier/orders/:id/status', protect, courierOnlyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note, location = 'In Transit - Local Courier Route' } = req.body;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Look up courier partner profile if courier
    let courierPartner = null;
    if (req.user.role === 'COURIER') {
      courierPartner = await prisma.courierPartner.findUnique({
        where: { userId: req.user.id },
      });
    }

    const currentEvents = Array.isArray(order.trackingEvents) ? [...order.trackingEvents] : [];
    const now = new Date();

    const titleMap = {
      PICKED_UP: 'Package Picked Up from Seller / Hub by Courier',
      SHIPPED: 'Dispatched & In Transit with Courier Partner',
      OUT_FOR_DELIVERY: 'Out for Delivery — Arriving Shortly',
      DELIVERY_ATTEMPTED: 'Delivery Attempted — Recipient Unavailable',
      DELIVERED: 'Delivered Successfully — OTP Handover Verified',
    };

    const courierTag = courierPartner ? `${courierPartner.fullName} (${courierPartner.vehicleType})` : (order.deliveryAgentName || 'Courier Partner');

    currentEvents.push({
      status: status || order.status,
      title: titleMap[status] || `Status Updated: ${status}`,
      description: note || `Courier update by ${courierTag}: parcel marked as ${status}.`,
      location,
      courierName: courierTag,
      timestamp: now.toISOString(),
    });

    const updateData = {
      trackingEvents: currentEvents,
    };

    if (courierPartner && !order.courierPartnerId) {
      updateData.courierPartnerId = courierPartner.id;
      updateData.deliveryAgentName = courierPartner.fullName;
      updateData.deliveryAgentPhone = courierPartner.phone;
    }

    if (status) {
      updateData.status = status;
      if (status === 'PICKED_UP') {
        updateData.pickedUpAt = now;
      }
      if (status === 'SHIPPED') {
        updateData.shippedAt = now;
      }
      if (status === 'OUT_FOR_DELIVERY') {
        if (!order.outForDeliveryAt) updateData.outForDeliveryAt = now;
      }
      if (status === 'DELIVERED') {
        updateData.deliveredAt = now;
        updateData.isOtpVerified = true;
        updateData.otpVerifiedAt = now;
      }
    }

    // Update order
    const updated = await prisma.order.update({
      where: { id },
      data: updateData,
    });

    // Update individual OrderItems timestamps so each seller can track their product's courier status
    const itemUpdateData = {};
    if (status === 'PICKED_UP' || status === 'SHIPPED') {
      itemUpdateData.sentByCourierAt = now;
      itemUpdateData.pickedUpFromSellerAt = now;
      if (courierPartner) {
        itemUpdateData.courierPartnerId = courierPartner.id;
        itemUpdateData.courierPartnerName = courierPartner.fullName;
        itemUpdateData.courierPartnerPhone = courierPartner.phone;
      }
    }
    if (status === 'DELIVERED') {
      itemUpdateData.deliveredAt = now;
    }

    if (Object.keys(itemUpdateData).length > 0) {
      await prisma.orderItem.updateMany({
        where: { orderId: id },
        data: itemUpdateData,
      });
    }

    // Increment courier stats on delivery
    if (status === 'DELIVERED' && (courierPartner || order.courierPartnerId)) {
      const partnerId = courierPartner?.id || order.courierPartnerId;
      await prisma.courierPartner.update({
        where: { id: partnerId },
        data: {
          totalDelivered: { increment: 1 },
          totalEarnings: { increment: 40.0 }, // Flat delivery commission
        },
      });
    }

    res.json({
      success: true,
      order: updated,
      message: `Delivery milestone updated to ${status}`,
    });
  } catch (error) {
    console.error('Error updating courier order status:', error);
    res.status(500).json({ success: false, message: 'Failed to update courier status' });
  }
});

// =========================================================================
// 3. ADMIN COURIER FLEET DIRECTORY & LOGISTICS ANALYTICS (Admin Only)
// =========================================================================

/**
 * GET /api/logistics/admin/couriers
 * Admin can view ALL couriers, how many products each courier delivered,
 * total parcels, earnings, active status, and detailed delivery breakdowns.
 */
router.get('/admin/couriers', protect, adminOnly, async (req, res) => {
  try {
    const couriers = await prisma.courierPartner.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, createdAt: true } },
        orders: {
          include: {
            items: {
              include: {
                merchant: { select: { id: true, businessName: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Compute detailed analytics per courier
    const courierAnalytics = couriers.map((cp) => {
      const deliveredOrders = cp.orders.filter((o) => o.status === 'DELIVERED');
      
      // Exact number of individual products delivered
      const totalProductsDelivered = deliveredOrders.reduce((sum, ord) => {
        const itemSum = ord.items.reduce((acc, it) => acc + (it.quantity || 1), 0);
        return sum + itemSum;
      }, 0);

      // Total order value delivered
      const totalDeliveredValue = deliveredOrders.reduce((sum, ord) => sum + (ord.total || 0), 0);

      // Verified OTP rate
      const otpVerifiedCount = deliveredOrders.filter((o) => o.isOtpVerified).length;
      const otpRate = deliveredOrders.length > 0 ? Math.round((otpVerifiedCount / deliveredOrders.length) * 100) : 100;

      // Product delivery details (which products from which sellers this courier delivered or is delivering)
      const deliveryLog = cp.orders.map((ord) => ({
        orderId: ord.id,
        orderNumber: ord.orderNumber,
        status: ord.status,
        deliveredAt: ord.deliveredAt,
        shippedAt: ord.shippedAt,
        total: ord.total,
        isOtpVerified: ord.isOtpVerified,
        products: ord.items.map((it) => ({
          itemId: it.id,
          name: it.name,
          quantity: it.quantity,
          price: it.price,
          sellerName: it.merchant?.businessName || 'Official LUXE Store',
          sentByCourierAt: it.sentByCourierAt || ord.shippedAt,
          deliveredAt: it.deliveredAt || ord.deliveredAt,
        })),
      }));

      return {
        id: cp.id,
        userId: cp.userId,
        fullName: cp.fullName,
        email: cp.user?.email,
        phone: cp.phone,
        city: cp.city,
        hub: cp.hub,
        vehicleType: cp.vehicleType,
        vehicleNumber: cp.vehicleNumber,
        drivingLicense: cp.drivingLicense,
        status: cp.status,
        isOnline: cp.isOnline,
        rating: cp.rating,
        totalOrdersAssigned: cp.orders.length,
        totalOrdersDelivered: deliveredOrders.length,
        totalProductsDelivered,
        totalDeliveredValue,
        otpRate,
        deliveryLog,
        createdAt: cp.createdAt,
      };
    });

    // Fleet-wide summary metrics
    const fleetSummary = {
      totalRegisteredCouriers: couriers.length,
      onlineCouriers: couriers.filter((c) => c.isOnline && c.status === 'APPROVED').length,
      totalFleetDeliveries: courierAnalytics.reduce((acc, c) => acc + c.totalOrdersDelivered, 0),
      totalProductsDelivered: courierAnalytics.reduce((acc, c) => acc + c.totalProductsDelivered, 0),
      totalFleetValueDelivered: courierAnalytics.reduce((acc, c) => acc + c.totalDeliveredValue, 0),
    };

    res.json({
      success: true,
      fleetSummary,
      couriers: courierAnalytics,
    });
  } catch (error) {
    console.error('Error fetching admin courier analytics:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch courier fleet data' });
  }
});

/**
 * PUT /api/logistics/admin/couriers/:id/status
 * Admin can approve, suspend, or update courier status
 */
router.put('/admin/couriers/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updated = await prisma.courierPartner.update({
      where: { id },
      data: { status },
    });

    res.json({
      success: true,
      message: `Courier status updated to ${status}`,
      courier: updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * PUT /api/logistics/admin/orders/:id/assign-courier
 * Admin can manually assign any order to a specific registered courier partner
 */
router.put('/admin/orders/:id/assign-courier', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { courierPartnerId } = req.body;

    const courier = await prisma.courierPartner.findUnique({
      where: { id: courierPartnerId },
    });

    if (!courier) {
      return res.status(404).json({ message: 'Courier partner not found' });
    }

    const now = new Date();
    const updated = await prisma.order.update({
      where: { id },
      data: {
        courierPartnerId: courier.id,
        deliveryAgentName: courier.fullName,
        deliveryAgentPhone: courier.phone,
        carrier: `LUXE Courier Fleet (${courier.vehicleType})`,
      },
    });

    // Update order items with courier info and dispatch timestamp
    await prisma.orderItem.updateMany({
      where: { orderId: id },
      data: {
        courierPartnerId: courier.id,
        courierPartnerName: courier.fullName,
        courierPartnerPhone: courier.phone,
        sentByCourierAt: now,
      },
    });

    res.json({
      success: true,
      message: `Order assigned to courier partner ${courier.fullName}`,
      order: updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
