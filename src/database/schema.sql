-- ============================================
-- Engree Database Schema for Supabase PostgreSQL
-- ============================================
-- This SQL file defines all tables, relationships, indexes,
-- and Row Level Security (RLS) policies as specified.
-- Run this in your Supabase SQL Editor to set up the database.
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE
-- Stores both clients and vendors
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL,
    user_type VARCHAR(10) NOT NULL CHECK (user_type IN ('client', 'vendor')),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster user lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_user_type ON users(user_type);

-- ============================================
-- VENDOR PROFILES TABLE
-- Extended profile data for vendors
-- ============================================
CREATE TABLE IF NOT EXISTS vendor_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    business_name VARCHAR(100) NOT NULL,
    description TEXT,
    automated_response VARCHAR(500),
    is_online BOOLEAN DEFAULT FALSE,
    last_seen_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for vendor lookups
CREATE INDEX IF NOT EXISTS idx_vendor_profiles_user_id ON vendor_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_vendor_profiles_is_online ON vendor_profiles(is_online);

-- ============================================
-- SERVICES TABLE
-- Services offered by vendors
-- ============================================
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendor_id UUID NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for service queries
CREATE INDEX IF NOT EXISTS idx_services_vendor_id ON services(vendor_id);
CREATE INDEX IF NOT EXISTS idx_services_is_active ON services(is_active);
CREATE INDEX IF NOT EXISTS idx_services_price ON services(price);

-- ============================================
-- WALLETS TABLE
-- User wallets with balance and escrow
-- ============================================
CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    balance DECIMAL(12, 2) DEFAULT 0 CHECK (balance >= 0),
    escrow_balance DECIMAL(12, 2) DEFAULT 0 CHECK (escrow_balance >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for wallet lookups
CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON wallets(user_id);

-- ============================================
-- PAYMENT CARDS TABLE
-- Linked payment cards (tokenized)
-- ============================================
CREATE TABLE IF NOT EXISTS payment_cards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    card_token VARCHAR(255) NOT NULL, -- Tokenized card from payment provider
    last_four_digits VARCHAR(4) NOT NULL,
    card_type VARCHAR(20) NOT NULL CHECK (card_type IN ('visa', 'mastercard', 'amex', 'other')),
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for card lookups
CREATE INDEX IF NOT EXISTS idx_payment_cards_wallet_id ON payment_cards(wallet_id);

-- ============================================
-- WALLET TRANSACTIONS TABLE
-- Transaction history for wallets
-- ============================================
CREATE TABLE IF NOT EXISTS wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL CHECK (type IN (
        'deposit', 'withdrawal', 'payment', 'payment_received',
        'escrow_hold', 'escrow_release', 'fee', 'refund'
    )),
    amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
    description TEXT,
    related_order_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for transaction queries
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet_id ON wallet_transactions(wallet_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_type ON wallet_transactions(type);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_created_at ON wallet_transactions(created_at DESC);

-- ============================================
-- CARTS TABLE
-- Shopping carts for clients
-- ============================================
CREATE TABLE IF NOT EXISTS carts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'checked_out', 'abandoned')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for cart lookups
CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id);
CREATE INDEX IF NOT EXISTS idx_carts_status ON carts(status);

-- ============================================
-- CART ITEMS TABLE
-- Items in cart (can be in_cart or in_wishlist)
-- ============================================
CREATE TABLE IF NOT EXISTS cart_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    vendor_id UUID NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1 CHECK (quantity >= 1),
    price_at_add DECIMAL(10, 2) NOT NULL, -- Price when added to cart
    options JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'in_cart' CHECK (status IN ('in_cart', 'in_wishlist', 'removed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for cart item queries
CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_vendor_id ON cart_items(vendor_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_status ON cart_items(status);

-- ============================================
-- ORDERS TABLE
-- Orders created from cart checkout
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vendor_id UUID NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
    total_amount DECIMAL(12, 2) NOT NULL CHECK (total_amount >= 0),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending', 'paid', 'in_progress', 'completed', 'confirmed', 'cancelled', 'disputed'
    )),
    cancellation_reason TEXT,
    cancelled_by UUID REFERENCES users(id),
    confirmed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for order queries
CREATE INDEX IF NOT EXISTS idx_orders_client_user_id ON orders(client_user_id);
CREATE INDEX IF NOT EXISTS idx_orders_vendor_id ON orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- ============================================
-- ORDER ITEMS TABLE
-- Individual items within an order
-- ============================================
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE SET NULL,
    quantity INTEGER DEFAULT 1 CHECK (quantity >= 1),
    price DECIMAL(10, 2) NOT NULL,
    options JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for order item queries
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- ============================================
-- CONVERSATIONS TABLE
-- Message conversations between clients/guests and vendors
-- ============================================
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_user_id UUID REFERENCES users(id) ON DELETE SET NULL, -- NULL for guests
    vendor_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    guest_session_id UUID, -- For non-logged-in users
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for conversation queries
CREATE INDEX IF NOT EXISTS idx_conversations_client_user_id ON conversations(client_user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_vendor_user_id ON conversations(vendor_user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_guest_session_id ON conversations(guest_session_id);
CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at ON conversations(last_message_at DESC);

-- ============================================
-- MESSAGES TABLE
-- Individual messages in conversations
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_user_id UUID REFERENCES users(id) ON DELETE SET NULL, -- NULL for guests/system
    sender_type VARCHAR(10) NOT NULL CHECK (sender_type IN ('client', 'vendor', 'guest', 'system')),
    content TEXT NOT NULL,
    display_name VARCHAR(100) DEFAULT 'Alien', -- 'Alien' or 'Unknown User' for guests
    status VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read')),
    is_automated BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for message queries
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status);

-- ============================================
-- NOTIFICATIONS TABLE
-- User notifications
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for notification queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ==================== Users Policies ====================

-- Users can read their own data
CREATE POLICY "Users can view own profile"
    ON users FOR SELECT
    USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update own profile"
    ON users FOR UPDATE
    USING (auth.uid() = id);

-- ==================== Vendor Profiles Policies ====================

-- Anyone can view vendor profiles (for browsing)
CREATE POLICY "Anyone can view vendor profiles"
    ON vendor_profiles FOR SELECT
    USING (true);

-- Vendors can update their own profile
CREATE POLICY "Vendors can update own profile"
    ON vendor_profiles FOR UPDATE
    USING (auth.uid() = user_id);

-- ==================== Services Policies ====================

-- Anyone can view active services
CREATE POLICY "Anyone can view active services"
    ON services FOR SELECT
    USING (is_active = true);

-- Vendors can manage their own services
CREATE POLICY "Vendors can manage own services"
    ON services FOR ALL
    USING (
        vendor_id IN (
            SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
        )
    );

-- ==================== Wallets Policies ====================

-- Users can only view their own wallet
CREATE POLICY "Users can view own wallet"
    ON wallets FOR SELECT
    USING (auth.uid() = user_id);

-- Users can only update their own wallet (through service layer)
CREATE POLICY "Users can update own wallet"
    ON wallets FOR UPDATE
    USING (auth.uid() = user_id);

-- ==================== Payment Cards Policies ====================

-- Users can view their own cards
CREATE POLICY "Users can view own cards"
    ON payment_cards FOR SELECT
    USING (
        wallet_id IN (
            SELECT id FROM wallets WHERE user_id = auth.uid()
        )
    );

-- Users can manage their own cards
CREATE POLICY "Users can manage own cards"
    ON payment_cards FOR ALL
    USING (
        wallet_id IN (
            SELECT id FROM wallets WHERE user_id = auth.uid()
        )
    );

-- ==================== Wallet Transactions Policies ====================

-- Users can view their own transactions
CREATE POLICY "Users can view own transactions"
    ON wallet_transactions FOR SELECT
    USING (
        wallet_id IN (
            SELECT id FROM wallets WHERE user_id = auth.uid()
        )
    );

-- ==================== Carts Policies ====================

-- Users can manage their own cart
CREATE POLICY "Users can manage own cart"
    ON carts FOR ALL
    USING (auth.uid() = user_id);

-- ==================== Cart Items Policies ====================

-- Users can manage items in their own cart
CREATE POLICY "Users can manage own cart items"
    ON cart_items FOR ALL
    USING (
        cart_id IN (
            SELECT id FROM carts WHERE user_id = auth.uid()
        )
    );

-- ==================== Orders Policies ====================

-- Clients can view their own orders
CREATE POLICY "Clients can view own orders"
    ON orders FOR SELECT
    USING (auth.uid() = client_user_id);

-- Vendors can view orders assigned to them
CREATE POLICY "Vendors can view assigned orders"
    ON orders FOR SELECT
    USING (
        vendor_id IN (
            SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
        )
    );

-- ==================== Order Items Policies ====================

-- Users can view items in orders they have access to
CREATE POLICY "Users can view order items"
    ON order_items FOR SELECT
    USING (
        order_id IN (
            SELECT id FROM orders 
            WHERE client_user_id = auth.uid()
            OR vendor_id IN (
                SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
            )
        )
    );

-- ==================== Conversations Policies ====================

-- Users can view their own conversations
CREATE POLICY "Users can view own conversations"
    ON conversations FOR SELECT
    USING (
        auth.uid() = client_user_id 
        OR auth.uid() = vendor_user_id
    );

-- ==================== Messages Policies ====================

-- Users can view messages in their conversations
CREATE POLICY "Users can view messages in own conversations"
    ON messages FOR SELECT
    USING (
        conversation_id IN (
            SELECT id FROM conversations 
            WHERE client_user_id = auth.uid()
            OR vendor_user_id = auth.uid()
        )
    );

-- Users can send messages in their conversations
CREATE POLICY "Users can send messages"
    ON messages FOR INSERT
    WITH CHECK (
        conversation_id IN (
            SELECT id FROM conversations 
            WHERE client_user_id = auth.uid()
            OR vendor_user_id = auth.uid()
        )
    );

-- ==================== Notifications Policies ====================

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
    ON notifications FOR SELECT
    USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
    ON notifications FOR UPDATE
    USING (auth.uid() = user_id);

-- ============================================
-- FUNCTIONS FOR UPDATED_AT TIMESTAMPS
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vendor_profiles_updated_at
    BEFORE UPDATE ON vendor_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_services_updated_at
    BEFORE UPDATE ON services
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at
    BEFORE UPDATE ON wallets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_carts_updated_at
    BEFORE UPDATE ON carts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cart_items_updated_at
    BEFORE UPDATE ON cart_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- INITIAL DATA (Optional - Platform Wallet)
-- ============================================

-- Create a system user for the Engreene platform wallet
-- Run these after creating the system user via Supabase Auth:
-- INSERT INTO users (id, email, username, user_type)
-- VALUES ('ENGREENE_SYSTEM_USER_ID', 'platform@engreene.com', 'Engreene', 'vendor');
-- 
-- INSERT INTO wallets (user_id)
-- VALUES ('ENGREENE_SYSTEM_USER_ID');

-- ============================================
-- SCHEMA COMPLETE
-- ============================================
