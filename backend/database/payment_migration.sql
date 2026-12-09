USE sportify_studio;

ALTER TABLE orders
ADD COLUMN razorpay_order_id VARCHAR(100) DEFAULT NULL,
ADD COLUMN razorpay_payment_id VARCHAR(100) DEFAULT NULL,
ADD COLUMN paid_at DATETIME DEFAULT NULL,
ADD UNIQUE KEY unique_razorpay_order (razorpay_order_id),
ADD UNIQUE KEY unique_razorpay_payment (razorpay_payment_id);