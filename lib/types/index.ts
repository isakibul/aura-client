export type Role = "USER" | "ADMIN" | "SUPERADMIN";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role | string;
};

export type ProductStatus = "DRAFT" | "PUBLISHED" | "UNLISTED";

export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  productCount?: number;
};

export type Product = {
  id: string;
  sku: string;
  slug?: string | null;
  name: string;
  brand?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  images?: string[];
  price: number | string;
  compareAtPrice?: number | string | null;
  categoryId?: string | null;
  category?: Category | null;
  status: ProductStatus;
  inventoryId?: string | null;
  stock?: number;
  averageRating?: number;
  reviewCount?: number;
  relatedProducts?: Product[];
  createdAt?: string;
  updatedAt?: string;
};

export type Review = {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string | null;
  comment?: string | null;
  verifiedPurchase: boolean;
  createdAt: string;
};

export type ReviewSummary = {
  average: number;
  count: number;
  distribution: { star: number; count: number }[];
};

export type WishlistRecord = {
  id: string;
  productId: string;
  createdAt: string;
  product: Product;
};

export type ShippingAddress = {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  postalCode?: string | null;
  country: string;
  isDefault: boolean;
};

export type CouponValidation = {
  valid: boolean;
  discount: number;
  message?: string;
  coupon?: {
    code: string;
    description?: string | null;
    discountType: "PERCENTAGE" | "FIXED";
    discountValue: number;
  };
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type CartItem = {
  productId: string;
  inventoryId: string;
  quantity: number;
};

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  price: number | string;
  quantity: number;
  total: number | string;
};

export type Order = {
  id: string;
  cartSessionId?: string | null;
  userId: string;
  userName: string;
  userEmail: string;
  shippingName?: string | null;
  shippingPhone?: string | null;
  shippingAddress?: string | null;
  paymentMethod?: string;
  subtotal: number | string;
  discount?: number | string;
  shippingFee?: number | string;
  tax: number | string;
  grandTotal: number | string;
  couponCode?: string | null;
  trackingNumber?: string | null;
  carrier?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  status: OrderStatus;
  createdAt: string;
  orderItems: OrderItem[];
};

export type UserProfile = {
  id: string;
  authUserId: string;
  name: string;
  email: string;
  address?: string | null;
  phone?: string | null;
  createdAt?: string;
  updatedAt?: string;
};
