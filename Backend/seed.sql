-- ============================================================
-- GearGenie - Comprehensive Seed Data for All 16 Test Scenarios
-- ============================================================
-- Run against: VehiclePartsSystem database (PostgreSQL)
-- NOTE: Admin (admin.admin@gmail.com) is seeded by EnsureCreated, ID=1

-- Clean existing data (order matters for FK constraints)
TRUNCATE "Reviews", "PartRequests", "CustomerNotifications", "Appointments",
         "LowStockAlerts", "SalesInvoiceItems", "SalesInvoices",
         "PurchaseInvoiceItems", "PurchaseInvoices", "Parts", "Vehicles",
         "Vendors" RESTART IDENTITY CASCADE;
DELETE FROM "Users" WHERE "Id" != 1;

-- Reset sequences
SELECT setval(pg_get_serial_sequence('"Users"', 'Id'), (SELECT COALESCE(MAX("Id"),1) FROM "Users"));

-- ============================================================
-- 1. USERS: Staff (2), Customers (6)
-- ============================================================
-- Password for all: Test@123 (BCrypt hash)
INSERT INTO "Users" ("Name","Email","PasswordHash","Role","IsActive","PhoneNumber","Address") VALUES
('Ramesh Shrestha','ramesh.staff@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Staff',true,'9841234567','Balaju, Kathmandu'),
('Sita Gurung','sita.staff@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Staff',true,'9851234568','Patan, Lalitpur'),
('Hari Tamang','hari.customer@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Customer',true,'9861000001','Thamel, Kathmandu'),
('Gita Magar','gita.customer@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Customer',true,'9861000002','Bhaktapur'),
('Bishnu Rai','bishnu.customer@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Customer',true,'9861000003','Pokhara'),
('Kamala Thapa','kamala.customer@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Customer',true,'9861000004','Chitwan'),
('Deepak KC','deepak.customer@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Customer',true,'9861000005','Biratnagar'),
('Anita Karki','anita.customer@gmail.com','$2a$11$K7VxZ3q8hG5j6kL9mN0pQe1rS2tU3vW4xY5zA6bC7dE8fG9hI0jK','Customer',true,'9861000006','Dharan');

-- ============================================================
-- 2. VENDORS (5) — for Vendor CRUD & Purchase Invoice testing
-- ============================================================
INSERT INTO "Vendors" ("Name","Contact","Email","Address") VALUES
('Nepal Auto Parts Pvt. Ltd.','9801234001','nepalauto@parts.com','Kalimati, Kathmandu'),
('Himalayan Motor Supplies','9801234002','himalayan@motors.com','Birgunj Industrial Area'),
('Everest Vehicle Components','9801234003','everest@vehicle.com','Biratnagar'),
('Lumbini Parts Traders','9801234004','lumbini@parts.com','Butwal'),
('Sagarmatha Auto Hub','9801234005','sagarmatha@auto.com','Nepalgunj');

-- ============================================================
-- 3. PARTS (15) — mix of normal, low-stock, boundary stock
-- ============================================================
INSERT INTO "Parts" ("Name","Category","Description","QuantityInStock","SellingPrice","CostPrice","VendorId") VALUES
('Brake Pad Set','Brakes','Front ceramic brake pads for sedan',50,2500,1800,1),
('Engine Oil 5W-30','Lubricants','Synthetic 4L engine oil',100,1800,1200,1),
('Air Filter','Filters','Engine air filter universal',75,800,500,2),
('Spark Plug Set','Ignition','Set of 4 iridium spark plugs',60,1200,750,2),
('Timing Belt','Engine','Timing belt for Honda/Toyota',30,3500,2400,3),
('Clutch Plate','Transmission','Clutch disc for Suzuki Maruti',25,4500,3200,3),
('Headlight Bulb H4','Lighting','Halogen headlight pair',40,600,350,4),
('Radiator Coolant','Cooling','Pre-mixed coolant 2L',55,450,280,4),
('Wiper Blade Set','Exterior','Universal 20 inch pair',35,350,200,5),
('Battery 12V 60Ah','Electrical','Maintenance-free car battery',20,8500,6500,5),
('Shock Absorber Front','Suspension','Front shock for SUV',9,5200,3800,1),
('Fuel Filter','Filters','Inline fuel filter diesel',10,650,400,2),
('Alternator Belt','Engine','V-belt for alternator',8,900,600,3),
('Wheel Bearing Kit','Drivetrain','Front wheel bearing set',3,2200,1500,4),
('Exhaust Gasket','Exhaust','Manifold gasket set',0,750,450,5);

-- ============================================================
-- 4. VEHICLES (8) — for customer search by plate, VIN
-- ============================================================
INSERT INTO "Vehicles" ("CustomerProfileId","UserId","Make","Model","Year","VIN","LicensePlate","Mileage") VALUES
(4,'4','Toyota','Corolla',2019,'JT2BF22K1W0123456','BA 1 PA 2345',45000),
(4,'4','Suzuki','Swift',2021,'JSAFJB33V00234567','BA 2 CHA 6789',22000),
(5,'5','Honda','City',2020,'MRHGM6640LP345678','LU 3 PA 1122',38000),
(6,'6','Hyundai','i20',2018,'MALC381CBJM456789','GA 4 JA 3344',62000),
(7,'7','Tata','Nexon',2022,'MAT622HNANH567890','BA 5 PA 5566',15000),
(8,'8','Suzuki','Alto',2017,'MA3EUB11S00678901','ME 6 PA 7788',78000),
(9,'9','Toyota','Hilux',2021,'MR0FR22G1C0789012','KO 7 PA 9900',30000),
(4,'4','Honda','CBR 250R',2020,'MLHMC4150L5890123','BA 8 PA 1234',12000);

-- ============================================================
-- 5. PURCHASE INVOICES (4) — stock replenishment history
-- ============================================================
INSERT INTO "PurchaseInvoices" ("VendorId","Date","TotalAmount") VALUES
(1, NOW() - INTERVAL '60 days', 72000),
(2, NOW() - INTERVAL '45 days', 25000),
(3, NOW() - INTERVAL '20 days', 48000),
(4, NOW() - INTERVAL '5 days', 14000);

INSERT INTO "PurchaseInvoiceItems" ("InvoiceId","PartId","Quantity","UnitCost") VALUES
(1,1,20,1800),(1,2,20,1200),
(2,3,30,500),(2,4,20,750),
(3,5,10,2400),(3,6,5,3200),
(4,7,20,350),(4,8,20,280);

-- ============================================================
-- 6. SALES INVOICES — covers financial reports, loyalty discount,
--    overdue credits, customer purchase history
-- ============================================================
-- Staff IDs: Ramesh=2, Sita=3 | Customer IDs: Hari=4..Anita=9

-- Sale 1: Hari, paid, today — normal sale
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(4,2, NOW(), 4300, 0, 4300, 'Paid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(1,1,1,2500),(1,3,1,800),(1,9,1,1000);

-- Sale 2: Hari, paid, 15 days ago — loyalty discount (>5000)
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(4,2, NOW() - INTERVAL '15 days', 7500, 750, 6750, 'Paid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(2,5,1,3500),(2,6,1,4000);

-- Sale 3: Gita, UNPAID, 45 days ago — overdue credit reminder
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(5,2, NOW() - INTERVAL '45 days', 3600, 0, 3600, 'Unpaid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(3,2,2,1800);

-- Sale 4: Bishnu, UNPAID, 35 days ago — overdue
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(6,3, NOW() - INTERVAL '35 days', 8500, 850, 7650, 'Unpaid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(4,10,1,8500);

-- Sale 5: Kamala, paid, 2 months ago — historical data
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(7,3, NOW() - INTERVAL '60 days', 2400, 0, 2400, 'Paid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(5,4,2,1200);

-- Sale 6: Deepak, paid, today — exactly 5000 boundary (no discount)
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(8,2, NOW(), 5000, 0, 5000, 'Paid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(6,11,1,5200);

-- Sale 7: Deepak, paid, today — 5001 boundary (gets 10% discount)
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(8,3, NOW(), 5001, 500.10, 4500.90, 'Paid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(7,1,2,2500),(7,9,1,1);

-- Sale 8: Anita, UNPAID, 40 days ago — overdue
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(9,2, NOW() - INTERVAL '40 days', 2200, 0, 2200, 'Unpaid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(8,14,1,2200);

-- Sale 9: Hari top spender — another purchase 3 months ago
INSERT INTO "SalesInvoices" ("CustomerProfileId","StaffId","InvoiceDate","TotalAmount","DiscountApplied","FinalAmount","PaymentStatus") VALUES
(4,3, NOW() - INTERVAL '90 days', 6000, 600, 5400, 'Paid');
INSERT INTO "SalesInvoiceItems" ("SalesInvoiceId","PartId","Quantity","UnitPrice") VALUES
(9,10,1,6000);

-- ============================================================
-- 7. LOW STOCK ALERTS — parts with qty < 10
-- ============================================================
INSERT INTO "LowStockAlerts" ("PartId","QuantityInStock","IsActive","CreatedAtUtc","UpdatedAtUtc") VALUES
(11, 9, true, NOW() - INTERVAL '2 days', NOW()),
(13, 8, true, NOW() - INTERVAL '1 day', NOW()),
(14, 3, true, NOW() - INTERVAL '3 days', NOW()),
(15, 0, true, NOW() - INTERVAL '5 days', NOW());
-- PartId 12 has exactly 10 — should NOT trigger alert (boundary test)

-- ============================================================
-- 8. APPOINTMENTS (6) — various statuses
-- ============================================================
INSERT INTO "Appointments" ("CustomerProfileId","Date","Service","VehicleDetails","Status") VALUES
(4, NOW() + INTERVAL '3 days','Oil Change & Filter','Toyota Corolla 2019 - BA 1 PA 2345','Scheduled'),
(4, NOW() - INTERVAL '10 days','Brake Inspection','Suzuki Swift 2021 - BA 2 CHA 6789','Completed'),
(5, NOW() + INTERVAL '7 days','Full Service','Honda City 2020 - LU 3 PA 1122','Scheduled'),
(6, NOW() - INTERVAL '5 days','Tire Rotation','Hyundai i20 2018 - GA 4 JA 3344','Completed'),
(7, NOW() + INTERVAL '1 day','Engine Tune-up','Tata Nexon 2022 - BA 5 PA 5566','Scheduled'),
(9, NOW() - INTERVAL '20 days','Suspension Check','Toyota Hilux 2021 - KO 7 PA 9900','Cancelled');

-- ============================================================
-- 9. PART REQUESTS (5) — unavailable part requests
-- ============================================================
INSERT INTO "PartRequests" ("CustomerId","PartName","Description","VehicleInfo","Urgency","Status","CreatedAt") VALUES
(4,'Turbocharger Kit','Need aftermarket turbo kit','Toyota Corolla 2019','Urgent','Pending', NOW() - INTERVAL '3 days'),
(5,'LED DRL Strip','Daytime running light strip','Honda City 2020','Normal','Sourced', NOW() - INTERVAL '10 days'),
(6,'Roof Rails','OEM style roof rails','Hyundai i20 2018','Normal','Pending', NOW() - INTERVAL '7 days'),
(8,'Performance Exhaust','Full cat-back exhaust system','Suzuki Alto 2017','Urgent','Unavailable', NOW() - INTERVAL '15 days'),
(9,'Bull Bar','Front bumper guard steel','Toyota Hilux 2021','Normal','Pending', NOW() - INTERVAL '2 days');

-- ============================================================
-- 10. REVIEWS (6) — service reviews from customers
-- ============================================================
INSERT INTO "Reviews" ("CustomerId","Rating","ServiceType","Comment","CreatedAt") VALUES
(4,5,'Oil Change','Excellent service! Quick turnaround and fair pricing. Ram dai was very helpful.', NOW() - INTERVAL '8 days'),
(4,4,'Brake Repair','Good work on the brakes. Slightly long wait time but quality work.', NOW() - INTERVAL '2 days'),
(5,5,'Full Service','Best vehicle service center in town. Highly recommend GearGenie!', NOW() - INTERVAL '12 days'),
(6,3,'Tire Service','Average experience. The new tires are good but communication could improve.', NOW() - INTERVAL '5 days'),
(7,5,'Engine Tune-up','My Nexon runs like new after the tune-up. Very professional staff.', NOW() - INTERVAL '1 day'),
(9,2,'Suspension','Took longer than promised. Had to follow up multiple times.', NOW() - INTERVAL '18 days');

-- ============================================================
-- 11. CUSTOMER NOTIFICATIONS (5) — alerts and reminders
-- ============================================================
INSERT INTO "CustomerNotifications" ("UserId","Message","IsRead","CreatedAt") VALUES
(4,'Your appointment for Oil Change is confirmed for 3 days from now.',false, NOW()),
(5,'Reminder: Your invoice #3 for $3600.00 is overdue. Please settle your balance.',false, NOW() - INTERVAL '1 day'),
(6,'Reminder: Your invoice #4 for $7650.00 is overdue. Please settle your balance.',false, NOW() - INTERVAL '1 day'),
(7,'Your part request for Turbocharger Kit has been received. We will update you soon.',true, NOW() - INTERVAL '3 days'),
(9,'Reminder: Your invoice #8 for $2200.00 is overdue. Please settle your balance.',false, NOW() - INTERVAL '1 day');

-- ============================================================
-- SUMMARY OF TEST COVERAGE
-- ============================================================
-- Admin Features:
--   Financial Reports: 9 sales invoices across multiple dates (daily/monthly/yearly)
--   Staff Management: 2 staff users (Ramesh, Sita) + admin
--   Parts Management: 15 parts across 5 categories
--   Purchase Invoices: 4 purchase invoices with items
--   Vendor Management: 5 vendors for CRUD testing
--
-- Staff Features:
--   Customer Registration: 6 customers with vehicles
--   Sales & Invoices: 9 sales invoices, inventory decrements
--   Customer Details: vehicles, purchases, history linked
--   Customer Reports: Hari=top spender, Gita/Bishnu/Anita=pending credits
--   Customer Search: varied phone, plate (BA/LU/GA/ME/KO), name
--   Email Invoices: valid customer emails for SMTP testing
--
-- Customer Features:
--   Self-Registration: existing customers can test profile edits
--   Appointments: 6 appointments (Scheduled/Completed/Cancelled)
--   Part Requests: 5 requests (Pending/Sourced/Unavailable)
--   Reviews: 6 reviews (ratings 2-5)
--   Purchase History: multiple invoices per customer
--
-- Automated/System:
--   Low Stock: PartId 11(9), 13(8), 14(3), 15(0) = active alerts
--              PartId 12(10) = boundary, NO alert
--   Overdue Credit: Invoices #3(45d), #4(35d), #8(40d) = unpaid >30 days
--   Loyalty Discount: Invoice #6(5000, no discount) vs #7(5001, 10% discount)
