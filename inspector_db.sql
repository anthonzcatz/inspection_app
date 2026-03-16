-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Feb 27, 2026 at 03:50 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `inspector_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `ins_inspection_detail`
--

CREATE TABLE `ins_inspection_detail` (
  `detail_id` int(11) NOT NULL,
  `insp_id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `is_present` tinyint(1) NOT NULL DEFAULT 1,
  `condition_status` enum('good','fair','for_repair','damaged','missing','n/a') NOT NULL DEFAULT 'good',
  `remarks` text DEFAULT NULL,
  `photo_path` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Per-item inspection results';

--
-- Dumping data for table `ins_inspection_detail`
--

INSERT INTO `ins_inspection_detail` (`detail_id`, `insp_id`, `item_id`, `is_present`, `condition_status`, `remarks`, `photo_path`) VALUES
(1, 3, 1, 1, 'good', 'Complete, reflectors intact', NULL),
(2, 3, 4, 1, 'for_repair', 'Hand brake feels loose, needs adjustment', NULL),
(3, 3, 5, 1, 'fair', 'Spare tire has low pressure', NULL),
(4, 3, 6, 1, 'good', 'Both beams working', NULL),
(5, 3, 7, 1, 'good', 'All rear lights OK', NULL),
(6, 3, 8, 1, 'good', 'Signals working', NULL),
(7, 3, 9, 1, 'good', 'Oil level OK', NULL),
(8, 3, 13, 1, 'good', 'Seatbelt functional', NULL),
(9, 3, 14, 1, 'damaged', 'Horn intermittent, sometimes no sound', NULL),
(10, 3, 16, 1, 'good', 'Tank 3/4 full', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `ins_inspection_finding`
--

CREATE TABLE `ins_inspection_finding` (
  `finding_id` int(11) NOT NULL,
  `insp_id` int(11) NOT NULL,
  `detail_id` int(11) DEFAULT NULL,
  `finding_type` enum('defect','recommendation') NOT NULL,
  `description` text NOT NULL,
  `priority` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  `action_taken` text DEFAULT NULL,
  `resolved_at` datetime DEFAULT NULL,
  `resolved_by` int(11) DEFAULT NULL,
  `status` enum('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Findings and defects requiring action';

--
-- Dumping data for table `ins_inspection_finding`
--

INSERT INTO `ins_inspection_finding` (`finding_id`, `insp_id`, `detail_id`, `finding_type`, `description`, `priority`, `action_taken`, `resolved_at`, `resolved_by`, `status`, `created_at`) VALUES
(1, 3, 2, 'defect', 'Hand brake loose - needs mechanical adjustment before operation', 'high', NULL, NULL, NULL, 'open', '2026-02-26 05:55:50'),
(2, 3, 3, 'defect', 'Spare tire low pressure - inflate to 100 PSI', 'medium', NULL, NULL, NULL, 'open', '2026-02-26 05:55:50'),
(3, 3, 5, 'damage', 'Horn intermittent - electrical issue, check wiring/relay', 'high', NULL, NULL, NULL, 'open', '2026-02-26 05:55:50');

-- --------------------------------------------------------

--
-- Table structure for table `ins_inspection_header`
--

CREATE TABLE `ins_inspection_header` (
  `insp_id` int(11) NOT NULL,
  `inspector_id` int(11) NOT NULL,
  `jny_unit_id` int(11) NOT NULL,
  `rt_id` int(11) NOT NULL,
  `driver_name` varchar(300) DEFAULT NULL,
  `inspection_datetime` datetime NOT NULL,
  `odometer` decimal(10,2) DEFAULT NULL,
  `location` varchar(225) DEFAULT NULL,
  `overall_status` enum('Good','Fair','For_Repair','Not_Roadworthy') NOT NULL DEFAULT 'Good',
  `remarks` text DEFAULT NULL,
  `submitted_at` datetime NOT NULL DEFAULT current_timestamp(),
  `reviewed_by` int(11) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `review_status` enum('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Main inspection record per submission';

--
-- Dumping data for table `ins_inspection_header`
--

-- --------------------------------------------------------

--
-- Table structure for table `ins_inspection_item`
--

CREATE TABLE `ins_inspection_item` (
  `item_id` int(11) NOT NULL,
  `item_code` varchar(50) NOT NULL,
  `item_name` varchar(225) NOT NULL,
  `description` text DEFAULT NULL,
  `is_daily` tinyint(1) NOT NULL DEFAULT 0,
  `is_weekly` tinyint(1) NOT NULL DEFAULT 0,
  `is_monthly` tinyint(1) NOT NULL DEFAULT 0,
  `is_quarterly` tinyint(1) NOT NULL DEFAULT 0,
  `status` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Inspection items with report type flags set by admin';

--
-- Dumping data for table `ins_inspection_item`
--

INSERT INTO `ins_inspection_item` (`item_id`, `item_code`, `item_name`, `description`, `is_daily`, `is_weekly`, `is_monthly`, `is_quarterly`, `status`, `created_at`) VALUES
(1, 'ITM001', 'Warning Device (Triangles/Flares)', 'Reflective triangles or road flares', 1, 1, 0, 0, 1, '2026-02-26 05:55:50'),
(2, 'ITM002', 'Fire Extinguisher', 'Must be within expiry and fully charged', 0, 1, 1, 0, 1, '2026-02-26 05:55:50'),
(3, 'ITM003', 'First Aid Kit', 'Complete contents, within expiry', 0, 0, 1, 0, 1, '2026-02-26 05:55:50'),
(4, 'ITM004', 'Brake System', 'Foot brake and hand brake function', 1, 0, 0, 0, 1, '2026-02-26 05:55:50'),
(5, 'ITM005', 'Tires & Wheels (All incl. Spare)', 'Tread depth, pressure, damage check', 1, 1, 0, 0, 1, '2026-02-26 05:55:50'),
(6, 'ITM006', 'Head Lights', 'High/low beam function', 1, 1, 0, 0, 1, '2026-02-26 05:55:50'),
(7, 'ITM007', 'Tail Lights & Brake Lights', 'All rear lights function', 1, 0, 0, 0, 1, '2026-02-26 05:55:50'),
(8, 'ITM008', 'Signal / Blinker Lights', 'Left and right signal function', 1, 0, 0, 0, 1, '2026-02-26 05:55:50'),
(9, 'ITM009', 'Engine Oil Level', 'Check via dipstick, no leaks', 1, 0, 0, 0, 1, '2026-02-26 05:55:50'),
(10, 'ITM010', 'Coolant / Radiator Level', 'Check reservoir and radiator', 0, 1, 0, 0, 1, '2026-02-26 05:55:50'),
(11, 'ITM011', 'Battery Condition', 'Terminals, fluid level, charge', 0, 1, 1, 0, 1, '2026-02-26 05:55:50'),
(12, 'ITM012', 'Windshield & Wipers', 'No cracks, wipers functional', 0, 1, 0, 0, 1, '2026-02-26 05:55:50'),
(13, 'ITM013', 'Seatbelt (Driver & Passenger)', 'Locks and retracts properly', 1, 0, 0, 0, 1, '2026-02-26 05:55:50'),
(14, 'ITM014', 'Horn', 'Audible and functional', 1, 0, 0, 0, 1, '2026-02-26 05:55:50'),
(15, 'ITM015', 'Hydraulic System', 'No leaks, proper pressure', 0, 1, 1, 0, 1, '2026-02-26 05:55:50'),
(16, 'ITM016', 'Fuel Level', 'Sufficient for operation', 1, 0, 0, 0, 1, '2026-02-26 05:55:50'),
(17, 'ITM017', 'Air Filter', 'Clean, no damage', 0, 0, 1, 0, 1, '2026-02-26 05:55:50'),
(18, 'ITM018', 'Transmission Oil', 'Level and condition check', 0, 0, 1, 1, 1, '2026-02-26 05:55:50'),
(19, 'ITM019', 'Chassis / Frame Condition', 'Cracks, bends, rust check', 0, 0, 1, 0, 1, '2026-02-26 05:55:50'),
(20, 'ITM020', 'Undercarriage (Equipment)', 'Tracks, rollers, sprockets', 0, 1, 1, 0, 1, '2026-02-26 05:55:50');

-- --------------------------------------------------------

--
-- Table structure for table `ins_inspector`
--

--
-- Table structure for table `ins_inspector`
--

CREATE TABLE `ins_inspector` (
  `inspector_id` int(11) NOT NULL,
  `employee_no` varchar(50) DEFAULT NULL,
  `full_name` varchar(225) NOT NULL,
  `email` varchar(225) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `mpin` varchar(250) DEFAULT NULL,
  `role` enum('admin','inspector','supervisor') NOT NULL DEFAULT 'inspector',
  `gender` enum('Male','Female','Other') DEFAULT NULL,
  `status` tinyint(1) NOT NULL DEFAULT 1,
  `image_path` varchar(250) DEFAULT NULL,
  `last_login` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='System users: admin, inspector, supervisor';

--
-- Dumping data for table `ins_inspector`
--

INSERT INTO `ins_inspector` (`inspector_id`, `employee_no`, `full_name`, `email`, `username`, `password`, `mpin`, `role`, `gender`, `status`, `image_path`, `last_login`, `created_at`) VALUES
(1, 'EMP001', 'Juan dela Cruz', 'juan@company.com', 'juan', '$2y$10$qJvTonqESPWH8BLmBuSU4uOalSIlN6S0Qyq54CUIZKLmgcaU.h0I2', '$2y$10$SulLz30SesbBGNiudAPdO.vppJ7YAMiH40jEFmRCX1eGF0dEYmBcW', 'inspector', 'Male', 1, 'inspector_1_1772853934177.jpg', '2026-03-10 09:40:22', '2026-02-26 05:55:50'),
(2, 'EMP002', 'Maria Santos', 'maria@company.com', 'john3', '$2y$10$xJvM2rYR1c2.AuPyrSpBDuVqmviSdIPIdw/NMTgWL.uUahwxa7tOO', '$2y$10$AuT1pLpwTU2u1BdIboaTI.fnJ/JtwHJiygEuF6TCGb6A4etDaxf4a', 'inspector', 'Female', 1, 'inspector_2_1772700345529.jpg', '2026-03-07 11:26:42', '2026-02-26 05:55:50'),
(3, 'EMP003', 'Pedro Reyes', 'pedro@company.com', 'pedro.reyes', '$2y$10$/VqSNFKAj99Qzm.1f/r7eOn131Lrix/cMR8S5G.2DhyQqMu5lND/S', '$2y$10$abcdefghijklmnopqrs0123456789ABCDEFGHIJKLMNOPQRS3333', 'supervisor', 'Male', 1, NULL, NULL, '2026-02-26 05:55:50'),
(4, 'ADM002', 'System Admin', 'admin@gmail.com', 'admin', '$2y$10$/VqSNFKAj99Qzm.1f/r7eOn131Lrix/cMR8S5G.2DhyQqMu5lND/S', '$2y$10$dhwj82ZdINx0PwxteOKw4OqOr/e6oDKQzONmO0ULyThbydTB.1XIS', 'admin', 'Male', 1, 'inspector_1_1772517887560.jpg', '2026-03-10 09:54:50', '2026-02-26 05:55:50'),
(13, 'emp011', 'delzenn andrey', 'delzenn@company.com', 'andrey', '$2y$10$KgutetY/g8loCAvyvZgZYuM0iynC0GG5nkwd50ijeuZbFNdjS7OyO', '$2y$10$BFlXqKFD.V1SAGxifl3VAevMGMHR8TLrPShdlPOqiPdmJC7T.l2C2', 'inspector', 'Male', 1, 'inspector_13_1773026363432.jpg', '2026-03-10 11:05:03', '2026-03-06 16:32:28');

--
-- Table structure for table `ins_inspector_unit`
--

CREATE TABLE `ins_inspector_unit` (
  `iu_id` int(11) NOT NULL,
  `inspector_id` int(11) NOT NULL,
  `jny_unit_id` int(11) NOT NULL,
  `date_assigned` datetime NOT NULL DEFAULT current_timestamp(),
  `date_end` datetime DEFAULT NULL,
  `assigned_by` int(11) DEFAULT NULL,
  `status` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Inspector to unit assignments';

--
-- Dumping data for table `ins_inspector_unit`
--

INSERT INTO `ins_inspector_unit` (`iu_id`, `inspector_id`, `jny_unit_id`, `date_assigned`, `date_end`, `assigned_by`, `status`) VALUES
(1, 1, 1, '2026-02-26 05:55:50', NULL, 4, 1),
(2, 1, 2, '2026-02-26 05:55:50', NULL, 4, 1),
(3, 2, 3, '2026-02-26 05:55:50', NULL, 4, 1),
(4, 2, 4, '2026-02-26 05:55:50', NULL, 4, 1),
(5, 3, 5, '2026-02-26 05:55:50', NULL, 4, 1);

-- --------------------------------------------------------

--
-- Table structure for table `ins_report_type`
--

CREATE TABLE `ins_report_type` (
  `rt_id` int(11) NOT NULL,
  `name` varchar(225) NOT NULL,
  `description` varchar(225) NOT NULL,
  `status` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Report types: Daily, Weekly, Monthly, Quarterly';

--
-- Dumping data for table `ins_report_type`
--

INSERT INTO `ins_report_type` (`rt_id`, `name`, `description`, `status`, `created_at`) VALUES
(1, 'Daily', 'Inspection performed every day before operation', 1, '2026-02-26 05:55:50'),
(2, 'Weekly', 'Inspection performed every week', 1, '2026-02-26 05:55:50'),
(3, 'Monthly', 'Inspection performed every month', 1, '2026-02-26 05:55:50'),
(4, 'Quarterly', 'Inspection performed every quarter', 1, '2026-02-26 05:55:50');

-- --------------------------------------------------------

--
-- Table structure for table `ins_unit_checklist`
--

CREATE TABLE `ins_unit_checklist` (
  `ucl_id` int(11) NOT NULL,
  `jny_unit_id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `is_required` tinyint(1) NOT NULL DEFAULT 1,
  `sort_order` int(5) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Items assigned per unit';

--
-- Dumping data for table `ins_unit_checklist`
--

INSERT INTO `ins_unit_checklist` (`ucl_id`, `jny_unit_id`, `item_id`, `is_required`, `sort_order`, `created_at`) VALUES
(1, 1, 1, 1, 1, '2026-02-26 05:55:50'),
(2, 1, 2, 1, 2, '2026-02-26 05:55:50'),
(3, 1, 3, 1, 3, '2026-02-26 05:55:50'),
(4, 1, 4, 1, 4, '2026-02-26 05:55:50'),
(5, 1, 5, 1, 5, '2026-02-26 05:55:50'),
(6, 1, 6, 1, 6, '2026-02-26 05:55:50'),
(7, 1, 7, 1, 7, '2026-02-26 05:55:50'),
(8, 1, 8, 1, 8, '2026-02-26 05:55:50'),
(9, 1, 9, 1, 9, '2026-02-26 05:55:50'),
(10, 1, 10, 1, 10, '2026-02-26 05:55:50'),
(11, 1, 11, 1, 11, '2026-02-26 05:55:50'),
(12, 1, 12, 1, 12, '2026-02-26 05:55:50'),
(13, 1, 13, 1, 13, '2026-02-26 05:55:50'),
(14, 1, 14, 1, 14, '2026-02-26 05:55:50'),
(15, 1, 16, 1, 15, '2026-02-26 05:55:50'),
(16, 1, 17, 1, 16, '2026-02-26 05:55:50'),
(17, 1, 18, 1, 17, '2026-02-26 05:55:50'),
(18, 1, 19, 1, 18, '2026-02-26 05:55:50'),
(19, 3, 4, 1, 1, '2026-02-26 05:55:50'),
(20, 3, 6, 1, 2, '2026-02-26 05:55:50'),
(21, 3, 9, 1, 3, '2026-02-26 05:55:50'),
(22, 3, 10, 1, 4, '2026-02-26 05:55:50'),
(23, 3, 13, 1, 5, '2026-02-26 05:55:50'),
(24, 3, 15, 1, 6, '2026-02-26 05:55:50'),
(25, 3, 16, 1, 7, '2026-02-26 05:55:50'),
(26, 3, 20, 1, 8, '2026-02-26 05:55:50');

-- --------------------------------------------------------

--
-- Table structure for table `ins_attachment`
--

CREATE TABLE `ins_attachment` (
  `attachment_id` int(11) NOT NULL,
  `insp_id` int(11) DEFAULT NULL,
  `image_path` varchar(500) DEFAULT NULL,
  `file_name` varchar(255) DEFAULT NULL,
  `file_size` decimal(10,2) DEFAULT NULL,
  `mime_type` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `uploaded_at` datetime NOT NULL DEFAULT current_timestamp(),
  `uploaded_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Inspection attachment images';

-- --------------------------------------------------------

--
-- Table structure for table `jny_truck_equipment`
--

CREATE TABLE `jny_truck_equipment` (
  `id` int(11) NOT NULL,
  `trucksBtype` varchar(30) NOT NULL,
  `make` varchar(30) NOT NULL,
  `plateModel` longtext NOT NULL,
  `engineNo` varchar(30) NOT NULL,
  `chassisNo` varchar(30) NOT NULL,
  `color` varchar(20) NOT NULL,
  `model` varchar(30) NOT NULL,
  `grossWt` varchar(50) NOT NULL,
  `netWt` varchar(50) NOT NULL,
  `owner` varchar(30) NOT NULL,
  `address` varchar(30) NOT NULL,
  `crNo` varchar(30) NOT NULL,
  `crDate` date NOT NULL,
  `orNo` varchar(20) NOT NULL,
  `expiryDate` date NOT NULL,
  `odoHr` varchar(30) NOT NULL,
  `driverOp` varchar(30) NOT NULL,
  `status` varchar(20) NOT NULL,
  `type` varchar(100) NOT NULL,
  `renewal_remark` varchar(100) NOT NULL,
  `set_fc` varchar(100) NOT NULL,
  `fc_remark` varchar(100) NOT NULL,
  `owner_type` varchar(100) NOT NULL,
  `TOTAL_RENTAL_PAYMENT` decimal(11,2) NOT NULL,
  `Total_EX_TE` decimal(11,2) NOT NULL,
  `TOTAL_INCOME` decimal(11,2) NOT NULL,
  `ordernum` int(100) NOT NULL,
  `xcode` varchar(100) NOT NULL,
  `mvf` varchar(200) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci ROW_FORMAT=COMPACT;

--
-- Dumping data for table `jny_truck_equipment`
--

INSERT INTO `jny_truck_equipment` (`id`, `trucksBtype`, `make`, `plateModel`, `engineNo`, `chassisNo`, `color`, `model`, `grossWt`, `netWt`, `owner`, `address`, `crNo`, `crDate`, `orNo`, `expiryDate`, `odoHr`, `driverOp`, `status`, `type`, `renewal_remark`, `set_fc`, `fc_remark`, `owner_type`, `TOTAL_RENTAL_PAYMENT`, `Total_EX_TE`, `TOTAL_INCOME`, `ordernum`, `xcode`, `mvf`) VALUES
(1, '9', 'MAF5371', 'ED03 ( ED06 )', '4HF1-758416', 'NKR66E-7498371', 'White', '2016', '4800', '2500', 'Angelito G. Ayam', 'Rizal Ave, Molave ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'DONE DAW wa me copy / damage wa na smke tst', '0', '', '1', 0.00, 0.00, 0.00, 1, 'ED03 / Elf Dump Isuzu', ''),
(2, '9', 'ANA3166', 'ED02 ( ED05 )', '4035G13885', 'FG538BD430291', 'White', '2014', '4800', '2400', 'BOB G ANDOR', 'MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 6, 'ED02 /ED05 Elf Dump Mitsubishi', ''),
(3, '2', 'CAF1351', 'ED04 ( ED07 ) ', '4HF1-712578', 'NKR66E-7551872', 'White', '2006', '3800', '1900', 'JNY AGRI-VENTURE CORP.', 'Molave ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 1, 'ED04 / Elf Dump Isuzu', ''),
(4, '10', 'KAH5707', 'EH02 ( EH09 ) ', '4M51-B45361', 'FE70EB-505999', 'White', '2019', '4800', '2400', 'RoseMarie Rosal Solibo', 'Culo, Molaev Zds', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 7, 'EH02 / Elf Hauler Truck Mitsubishi', ''),
(5, '11', 'NFY1752', 'TD04  ( TD17 ) ( TEN WHEELER HOWO DUMPTRUCK)', 'NONE', 'LZZ5ELSD7LA561089', 'White', '2020', '20000', '10000', 'Salug Valley Enterprises & Dev', 'Burgos, Madasigon Molave Zds', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', ' TAMBUTSO NAAS KILID', '2.5', 'xxx', '1', 0.00, 0.00, 0.00, 2, 'TD04 / HOWO Dumptruck', ''),
(6, '14', 'CBJ4468', 'TM02 ( TM16 )', '8DC9353754', 'FV413J-550140', 'White', '2006', '24000', '12000', 'United Auctioneers Inc.', 'Olongapo City, Zambales Region', '0', '0000-00-00', '0', '0000-00-00', '0', '79', 'Active', 'Truck', 'NS', '0', '', '4', 0.00, 0.00, 0.00, 8, 'TM02 / Transit Mixer Fuso Orange/white', ''),
(7, '11', 'CAA8722', 'TD01 ( TD10 ) ', '8DC11-517808', 'FV519JX-502117', 'White', '2006', '24000', '12000', 'JNY-AGRI-VENTURES CORP.', 'Molave ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '205', 'Active', 'Truck', '', '1.7', 'xx', '1', 0.00, 0.00, 0.00, 2, 'TD01 / Ten Wheelers Truck Fuso', ''),
(8, '11', 'CBJ1679', 'TD02 ( TD11 )', '8DC11-511907', 'FV519JX-700508', 'White', '2006', '24000', '12000', 'United Auctioneers Inc.', 'Olongapo City, Zambales Region', '0', '0000-00-00', '0', '0000-00-00', '0', '154', 'Active', 'Truck', '', '1.77', 'xxx', '1', 0.00, 0.00, 0.00, 9, 'TD02 / Ten Wheelers Truck Fuso', ''),
(9, '5', 'JAD5716', 'FB 01/ BT01', '4D33-D57241', 'FE537E-501044', 'White', '2019', '4800', '2400', 'RoseMarie Rosal Solibo', 'Culo, Molaev Zds', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', 'eb03 change to fb02', '1', 0.00, 0.00, 0.00, 6, 'BT01/FB01 Forward W / Boom Truck Isuzu', ''),
(10, '1', '0301-0000331587', 'FD01 ', '6M61-081229', 'FK71HC-765857', 'White', '2006', '8500', '4250', 'JNY-AGRI-VENTURES CORP.', 'MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'NS', '0', '', '1', 0.00, 0.00, 0.00, 7, 'FD01 / Forward Dump Truck Fuso ', ''),
(11, '13', 'CBJ1113', 'WT01 ( WT15 ) ', '6M60-112724', 'FK61F-704696', 'White', '2006', '8000', '4000', 'United Auctioneers Inc.', 'SBFZ- Olongapo City, Zambales ', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'Missing OR', '0', '', '4', 0.00, 0.00, 0.00, 3, 'WT01 / Water Truck Forward Fuso Fighter Blue', ''),
(12, '11', 'JAK1393', 'TD03 ( TD13 ) ', '8DC11-533637', 'FV50KJX-530603', 'White', '2020', '15000', '7500', 'Rosemarie Solibio', 'MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '192', 'Active', 'Truck', '', '1.88', 'xxx', '1', 0.00, 0.00, 0.00, 3, 'TD03 / Ten Wheelers Truck Mitsubishi', ''),
(13, '12', 'CBB1408', 'FB14/ / BT02', '6HE1-817385', 'FRR32H1-3000068', 'White', '2006', '800', '400', 'United Auctioneers Inc.', 'SBFZ- Olongapo City, Zambales ', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'NS para dali', '0', '', '4', 0.00, 0.00, 0.00, 8, '(FB14) BT02 / Foward W/Boom Truck Isuzu', ''),
(15, '2', 'KAL1900', 'ED07 ( ED20 ) ', '4HF1-214469', 'NKR66E-7423413', 'White', '2020', '4500', '250', 'Lito Ayam & JNY', 'Talisay , Cebu Region 7', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', ' On or After Aug. 1, 2022 . Wa gi paapil ni shine / PA CHNGE COLOR -frm allan', '0', '', '2', 0.00, 0.00, 0.00, 99, 'ED07 / Elf Dump Isuzu', ''),
(16, '9', 'YJM493', 'ED01 ( ED04 )', '4HF1-303574', 'NKR66E-7436591', 'White', '2005', '4800', '2400', 'Lito Ayam', 'SAMPLE', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 3, 'ED01 / Elf Dump Isuzu', ''),
(17, '1', 'JAE3241', 'EH01 ( EH08 )', '4HG-479093', 'NKR715E-7412358', 'White', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 61812.66, -61812.66, 1, 'EH01 / Elf Hauler Truck Isuzu', ''),
(18, '1', 'CAH5137', 'FD02 ', '6M61-067800', 'FK71HC-765460', 'White', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'NS', '0', '', '1', 0.00, 0.00, 0.00, 7, 'FD02 / Fighter Dump Truck Fuso ', ''),
(19, '14', 'CBJ1902', 'TM01 ( TM12 )', '8DC10-428237', 'FV416J-750359', 'Black', '2006', '24000', '12000', 'United Auctioneers Inc.', 'SBFZ - OLONGAPO CITY, ZAMBALES', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'DONE RNEW FROM LTO  wa me copy', '1.8', 'way sure', '4', 0.00, 0.00, 0.00, 2, 'TM01 / Transit Mixer Fuso Black', ''),
(20, '9', 'KAK8672', 'ED05 ( ED18 )', '4HF1-324555', 'NKR66E-7453442', 'White', '2020', '4500', '2250', 'Lito Ayam & JNY', '', '0', '0000-00-00', '0', '0000-00-00', '0', '157', 'Active', 'Truck', '', '0', '', '2', 0.00, 0.00, 0.00, 2, 'ED05 / Elf Dump Isuzu', ''),
(21, '9', 'JAL1782', 'ED06 ( ED19 )', '4HF1-68379', 'NKRGGE-754665', 'White', '2021', '4800', '2400', 'Lito Ayam & JNY', '', '0', '0000-00-00', '0', '0000-00-00', '0', '202', 'Active', 'Truck', '', '0', '', '2', 0.00, 0.00, 0.00, 2, 'ED06 / Elf Dump Isuzu', ''),
(22, '30', '849UBJ', 'TVS-01 Dmge', '0F5HK1400506', 'MD625NF55K1H10417', 'White', '2019', '100', '50', 'RENE REYES', 'molave ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '2021', '0', '', '1', 0.00, 0.00, 0.00, 0, 'TVS-01', '1303-00001149522'),
(23, '17', 'NONE', 'PL01 / PAYLOADER HITACHI 50', 'SAMPLE', 'SAMPLE', 'White', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '1', 0.00, 0.00, 0.00, 0, 'PAYLOADER HITACHI 50', ''),
(24, '1', 'KAL7356', 'MD01 ( MD21 )', 'F6A-6605924', 'DD51B-510699', 'White', '2021', '1400', '700', 'ANGELITO AYAM', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 6, 'MD01 / Multicab Dump', ''),
(25, '16', 'TEMP. 123003', 'SUV01', 'K6A7710962', 'DA5T133627', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Truck', 'NAHALIN NA', '0', '', '1', 0.00, 0.00, 0.00, 3, '', ''),
(26, '16', 'KAL9121', 'SUV02 ', 'K6A-8976976', 'DG63T-780573', 'WHITE', '2021', '2100', '1100', 'LITO AYAM', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 1, 'SUV02 YAMASHIGE MANUAL', ''),
(27, '16', 'KAL9122', 'SUV03 ', 'K6A-7037787', 'DA63T-485813', 'NONE', '2021', '2100', '1100', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 2, 'SUV03 AUTOMATIC', ''),
(28, '18', 'NONE', 'FL01 / FORKLIFT TCM 2.5T', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '1', 0.00, 0.00, 0.00, 0, 'FL01 / FORKLIFT TCM 2.5T	', ''),
(29, '19', 'NONE', 'RR01 / Pison KAWASAKI 4T', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '2', 0.00, 0.00, 0.00, 0, 'RR01 / Pison KAWASAKI 4T', ''),
(30, '19', 'NONE', 'RR02 / Pison SAKAI 3.5T', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '206', 'Active', 'Equipment', '', '0', '', '2', 0.00, 69595.71, -69595.71, 0, 'RR02 / Pison SAKAI 3.5T', ''),
(31, '19', 'NONE', 'RR03 / Pison SAKAI 2T', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '2', 0.00, 6758.99, -6758.99, 0, 'RR03 / Pison SAKAI 2T', ''),
(32, '19', 'NONE', 'RR04 / Pison SAKAI 4T', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '220', 'Active', 'Equipment', '', '2.3', 'final set 6-9-22', '2', 0.00, 0.00, 0.00, 0, 'RR04 / Pison SAKAI 4T', ''),
(33, '20', 'NONE', 'BH01  / Backhoe MITSUBISHI 35', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '187', 'Active', 'Equipment', '', '0', '', '1', 500.00, 37573.82, -37073.82, 0, 'BH01 / Backhoe MITSUBISHI 35', ''),
(34, '20', 'NONE', 'BH02 - DOY KAPA', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '0', 'Doy kapa', '1', 0.00, 0.00, 0.00, 0, 'BH02 / Backhoe KOMATSU PC40', ''),
(35, '20', '-', 'BH03 / Backhoe HITACHI ZAXIS 40', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '208', 'Active', 'Equipment', '', '4.2', 'final set 6-9-22 by litrs', '1', 650.00, 108473.27, -107823.27, 0, 'BH03 / Backhoe HITACHI ZAXIS 40', ''),
(36, '20', '-', 'BH04 / Backhoe KOMATSU Wheeltype PC150', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'Lito Ayam & JNY', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '4', 0.00, 412457.23, -412457.23, 0, 'BH04 / Backhoe KOMATSU PC150', ''),
(37, '20', '-', 'BH05  / Backhoe CATERPILLAR 320D', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'Lito Ayam & JNY', '', '0', '0000-00-00', '0', '0000-00-00', '0', '8', 'Active', 'Equipment', '', '0', '', '4', 0.00, 0.00, 0.00, 0, 'BH05 / Backhoe CATERPILLAR 320D', ''),
(39, '20', 'NONE', 'Bhoe Zaxis 200-2 NY', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '4', 74264.00, 0.00, 74264.00, 0, 'Bhoe Zaxis 200-2 NY', ''),
(40, '17', 'NONE', 'PL02 / L16  Payloader (TCM)', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '1', 109314.00, 795676.09, -686362.09, 0, 'PL02 / L16 Payloader (TCM)', ''),
(41, '21', 'NONE', 'BD01 / Bulldozer Komatsu D21A', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '1', 390570.00, 99007.56, 291562.45, 999, 'BD01/Bulldozer Komatsu D21A', ''),
(42, '20', 'NONE', 'HITACHIX75-2', 'NONE', 'NONE', 'White', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '0', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(43, '20', 'SAMPLE', 'HITACHIX75', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '0', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(44, '20', 'NONE', 'Bhoe Zaxis 200-1 NY', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', 'HITACHI ZAXIS200(CONC)', '4', 0.00, 0.00, 0.00, 0, 'Bhoe Zaxis 200-1 NY', ''),
(45, '20', 'NONE', 'HITACHI ZAXIS200(JIM)', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '0', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(46, '22', 'NONE', 'CAT PISON (Province/CONC)', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'PROVINCE', 'CONCEPTION', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '3', 0.00, 0.00, 0.00, 0, 'CAT PISON (Province/CONC)	', ''),
(47, '13', 'CCO4498', 'WT03 ( WT30 )', '6BG1-765927', 'FRR12FA-3602478', 'YELLOW / WHITE', '2004', '8000', '4000', '', '-', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '4', 0.00, 0.00, 0.00, 8, 'WT03 /WT30 Water Truck Tanker Yellow', '030100000216017'),
(48, '20', '-', 'BH06  / Backhoe HITACHI ZAXIS 75', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', 'SAMPLE', '0', '0000-00-00', '0', '0000-00-00', '0', '218', 'Active', 'Equipment', '', '2', 'not sure', '1', 1700.00, 47735.45, -46035.45, 0, 'BH06 / Backhoe HITACHI ZAXIS 75', ''),
(49, '9', 'KAL8351', 'ED08 ( ED22 ) ', '4HF1-197266', 'NKR66E-7415593', 'SAMPLE', '2020', '4500', '2250', 'Lito Ayam & JNY', 'SAMPLE', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '2', 0.00, 0.00, 0.00, 1, 'ED08 / Elf Dump Isuzu', ''),
(50, '20', '-', 'B-HOE KOMATSU (NEW)', 'NONE', 'NONE', 'orange', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '0', '', '4', 0.00, 0.00, 0.00, 0, '', ''),
(51, '20', 'NONE', 'BH08 / Backhoe KOMATSU PC78', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '42', 'Active', 'Equipment', '', '0', '', '1', 1200.00, 208174.82, -206974.82, 0, 'BH08 / Backhoe KOMATSU PC78', ''),
(52, '9', 'KAM1509', 'SUV04 / Isuzo Elf Dropside Doublecab', '4JG2-287344', 'NHS69E-7415237', 'NONE', '2020', '4300', '2150', 'ANGELITO G.  AYAM', 'Zamora St. Molavve ZDS region ', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '2', 0.00, 0.00, 0.00, 9, 'SUV04 / Isuzo Elf Dropside Doublecab', ''),
(53, '20', '-', 'Backhoe Volvo EC210DL-2 NY', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'JNY', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '4', 0.00, 0.00, 0.00, 0, 'Backhoe Volvo EC210DL-2', ''),
(54, '3', 'NONE', 'Walk Behind Yellow ( WB02 )', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'Lito Ayam', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '1', 0.00, 0.00, 0.00, 0, 'Walk Behind Yellow ( WB02 )', ''),
(57, '29', 'KAG5411', 'WIGO', '1KRA578711', 'MHKA4DF5FMJ054501', 'None', 'None', 'None', 'None', 'None', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'SBP Nov 1, 2024 from LTO', '0', '', '1', 0.00, 0.00, 0.00, 1, 'WIGO', ''),
(58, '25', 'NONE', 'RICKER', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'Moave', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '0', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(59, '14', 'CAG1553', 'TM03 ( TM25 )', '8DC10-420204', 'FV416J-550736', 'Silver', '2006', '24000', '12000', 'NRMM CONSTRUCTION & DEVT CORP', '', '0', '0000-00-00', '0', '0000-00-00', '0', '31', 'Active', 'Truck', '', '0', '', '4', 0.00, 0.00, 0.00, 3, 'TM03 / Transit Mixer Fuso White', ''),
(60, '14', 'NAY1215', 'TM04 ( TM26 ) ', 'WP10336E531618B019179', 'LFCDH95P9J1004050', 'WHITE', '2018', '20000', '10000', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '235', 'Active', 'Truck', 'NO SHOW , NAA SA KILID ANG TAMBUTSO', '0', '', '4', 0.00, 0.00, 0.00, 5, 'TM04 /  Transit Mixer Sany', ''),
(61, '26', 'NONE', 'BM03', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '0', '', '2', 0.00, 0.00, 0.00, 0, 'BM03 / Bagger Mixer', ''),
(62, '30', 'J1315G    5', 'MTR XRM 125 FI Junrey', 'KPYR1E012927', 'KPYR1012954', '', '2017', '220', '110', 'ANGELITO AYAM', 'Zamora St. Molavve ZDS region ', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '0', '', '1', 0.00, 0.00, 0.00, 999, '-', '090100000318928'),
(63, '13', 'CBJ2041', 'WT02 ( WT23 ) ', '6M70-309869', 'FU50JNX-520037', '', '2006', '24000', '12000', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '134', 'Active', 'Truck', 'NNB AUG 2', '0', '', '4', 0.00, 0.00, 0.00, 1, 'WT02 / Water Truck Ten Wheeler Fuso white', ''),
(64, '9', 'TEMP. 090810', 'ED09 ( ED24 )', '4HF1-218984', 'NKR66E-7425398', 'WHITE', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'pending', '0', '', '1', 0.00, 0.00, 0.00, 99, 'ED09 / Elf Dump Isuzu', ''),
(65, '26', 'NONE', 'BM01', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '0', '', '2', 0.00, 0.00, 0.00, 0, 'BM01 / Bagger Mixer', ''),
(66, '11', 'NONE', 'DT004 / NRMM', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '0', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(67, '11', 'NONE', 'DT002 / NRMM', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '0', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(68, '30', '4458JA    8', 'Motor XRM PRINTING', '', 'XRM14019467', '', '2007', '', '', 'ANGELITO AYAM', 'molave ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '0', '', '1', 0.00, 0.00, 0.00, 0, '', '09309072'),
(69, '29', 'GENERATOR 01', 'GENERATOR', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '0', '', '4', 0.00, 0.00, 0.00, 0, '', ''),
(70, '22', 'NONE', 'PISON DYNAPAC', 'None', 'None', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '206', 'Active', 'Equipment', '', '0', '', '4', 0.00, 0.00, 0.00, 0, 'PISON DYNAPAC', ''),
(71, '20', 'NONE', 'BH07 / Backhoe  Komatsu PC40 ', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '97', 'Active', 'Equipment', '', '0', '', '1', 650.00, 165064.52, -164414.52, 0, 'BH07 / Backhoe  Komatsu PC40 ', ''),
(72, '39', 'KBC 1160', 'MT01 /  MOBILE TANKER', '4HF1-195768', 'NKS66G-7400078', 'WHITE', '2023', '4200', '2100', 'ROSEMARIE ROSAL SOLIBIO', 'ZAMORA ST MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', 'SANNY MIXER', '1', 0.00, 0.00, 0.00, 99, 'MOBILE TANKER', '101700008216531'),
(73, '22', 'None', 'Pison Lonking CDM510B', 'None', 'None', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '4', 0.00, 0.00, 0.00, 0, 'Pison Lonking CDM510B', ''),
(74, '28', 'NCN1857', 'HILUX', '2GD8131822', 'MR0CB8DD5G1325124', '', '', '2810', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '0', '', '1', 0.00, 0.00, 0.00, 7, 'HILUX', ''),
(75, '29', '-', 'OTHERS', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '0', '', '1', 0.00, 0.00, 0.00, 0, '', ''),
(76, '31', 'CBP3654', 'TP01 ( TP27 )Thermoplastic Isuzo Elf Doublecab', '4HL1-121725', 'NPR81P-7002589', 'YELLOW', '2006', '4300', '2150', 'RETUERTO, SEANNE KIENTH L', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '4', 0.00, 0.00, 0.00, 4, 'TP01 ( TP27 )Thermoplastic Isuzo Elf Doublecab', ''),
(77, '30', '-', 'MOTOR / BAJAH / TRIWHEELER', 'AZZWHG69774', 'MD2A25BZ1HWG20692', '', '2017', '423', '211', 'ROSEMARIE ROSAL SOLIBIO', 'Molave', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '', '', '1', 0.00, 0.00, 0.00, 999, '', '090100000325576'),
(78, '14', 'NFY3527', 'TM05 ( TM28 )', 'WD61547200107013437', 'LZZ5BLSD7LA555088', '', '2020', '20000', '10000', 'Salug Valley Enterprises & Dev', '', '0', '0000-00-00', '0', '0000-00-00', '0', '29', 'Active', 'Truck', 'NS', '', '', '4', 0.00, 0.00, 0.00, 7, 'TM05 / Transit Mixer HOWO', ''),
(79, '20', '-', 'LGU JOSEFINA / BACK HOE CAT. 3', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '3', 72000.00, 0.00, 72000.00, 0, 'LGU JOSEFINA / BACK HOE CAT. 3', ''),
(80, '22', '-', 'LGU JOSEFINA PISON CAT. ', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '', '', '6', 79339.00, 0.00, 79339.00, 0, 'PISON CAT MUN. LGU JOSEFINA', ''),
(81, '32', '-', 'LGU JOSEFINA GRADER ', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '6', 390000.00, 0.00, 390000.00, 0, 'GRADER 120K CAT MUN. LGU JOSEFINA', ''),
(82, '4', '-', 'JNY Mobile Truck', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '3', 0.00, 0.00, 0.00, 999, '', ''),
(83, '26', 'NONE', 'BM02', 'NONE', 'NONE', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '2', 0.00, 0.00, 0.00, 0, 'BM02 / Bagger Mixer', ''),
(84, '20', '00', 'NY TE', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(85, '29', 'municipal', 'mun. equipment', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '', '', '3', 0.00, 0.00, 0.00, 0, '', ''),
(86, '30', '092004', 'MTR Bajaj ( Jomar / Carl )', 'PFYWLM67064', 'MD2837AY4LWM74235', '', '2020', '243', '122', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', 'PATAY PA TOA SA JUNS MOTOR', '', '', '1', 0.00, 0.00, 0.00, 0, 'Motor Bajaj ( Jomar )', '092000001037628'),
(87, '20', '-', 'BACK HOE KATO', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'BACK HOE KATO', ''),
(88, '32', 'NONE', 'GRADER SDLG RML', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '216', 'Active', 'Equipment', '', '', '', '3', 530700.00, 0.00, 530700.00, 0, 'GRADER SDLG RML', ''),
(89, '22', 'NONE', 'PISON RML', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '3', 107000.00, 0.00, 107000.00, 0, 'PISON RML', ''),
(90, '22', 'NONE', 'Pison Kawasaki KV4WC 4T NY', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'Pison Kawasaki NY 4T', ''),
(91, '20', 'NONE', 'BHOE ZAXIS 225-2', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'BACK HOE ZAXIS 225-2', ''),
(92, '32', 'NONE', 'Grader GD-655 NY', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'Grader GD-655 NY', ''),
(93, '20', '-', 'B-HOE HITACHI EX120 NRMM', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'B-HOE HITACHI EX120 NRMM', ''),
(94, '22', 'NONE', 'PISON VOLVO NRMM', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '3', 0.00, 0.00, 0.00, 0, 'PISON VOLVO NRMM', ''),
(95, '21', 'NONE', 'BD02/Bulldozer Mitsubishi BD2G', 'NONE', 'NONE', '', '', '', '', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '2', 0.00, 0.00, 0.00, 0, 'BD02/ Bulldozer Mitsubishi BD2G', ''),
(96, '29', 'NONE', 'WATER PUMP', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '2', 0.00, 0.00, 0.00, 0, 'WATER PUMP', ''),
(97, '30', '201JTG     1', 'Motor CRF Engr. Paul', 'KD12E7108016', 'MH1KD1273NK107952', 'Green', '2022', '232', '116', '', 'None', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '', '', '2', 0.00, 0.00, 0.00, 0, 'CRF Honda', '092000001092360'),
(98, '30', '200JTG     0', 'Motor KLX   Engr. Elrie', 'LX150CEWW6935', 'MH4LX150FFJP28351', 'Red Orange', '2023', '278', '139', '', 'Molave', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '2026 pa', '', '', '2', 0.00, 0.00, 0.00, 0, 'KLX Kawasaki', ''),
(99, '1', 'LAK1013', 'TD05 ( TD29 ) ( TEN WHEELER HOWO DUMPTRUCK)', 'WD61547210807033007', 'LZZ5ELSD7MA910267', '-', '2022', '27500', '13750', '-', '-', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '2025 Pa Daw', '', '', '1', 0.00, 0.00, 0.00, 3, 'TD05 HOWO Dumptruck', ''),
(100, '30', '092006', 'Motor XRM Fi  Dennis', 'KPYS1E010256', 'KPYS1010247', '', '', '219', '109', 'ANGELITO AYAM', 'CULO MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '', '', '1', 0.00, 0.00, 0.00, 0, '-', '092000000997532'),
(101, '20', 'NONE', 'Volvo JNY 2', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '4', 0.00, 0.00, 0.00, 0, '', ''),
(102, '20', 'NONE', 'BHOE ZAXIS 210 NY', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'BHOE ZAXIS 210 NY', ''),
(103, '3', 'NONE', 'Walk Behind Green ( WB01 )', 'None', 'None', 'Green', '', '', '', 'Lito Ayam', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '1', 0.00, 1764.80, -1764.80, 0, 'Walk Behind Green ( WB01 )', ''),
(104, '4', 'AEA1390', 'PM01', 'D1242140817023437', 'LZZ5CLVB0EA798834', '', '', '8000', '4000', 'MAYOR EX OCAPAN', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'WALA NA. NAA NI MAYOR EX', '', '', '7', 0.00, 0.00, 0.00, 99, 'TRAILER NEW', ''),
(105, '3', '-', 'Walk Behind  Yellow ( WB03 )', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'Walk Behind  ( WB03 )', ''),
(106, '30', 'J1961G    1', 'MOTOR BAJAJ JUSTINE', 'DUZWLK11191', 'MD2A1BAY2LWK32034', 'Black', '2020', '239', '119', 'ANGELITO AYAM', 'CULO MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '', '', '1', 0.00, 0.00, 0.00, 0, '-', '092000001028811'),
(107, '1', 'KAN2960', 'TD06/ ( TEN WHEELER HOWO DUMPTRUCK)', '', 'LZZ5EL5D1MA909972', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'NS TAMBUTSO KILID', '', '', '1', 0.00, 0.00, 0.00, 99, 'TD06/ HOWO Dumptruck', ''),
(108, '30', '808UBJ', 'TVS-02 Motorpool', '0F5HK1400680', 'MD625NF54K1H09873', '-', '2019', '100', '50', 'RENE REYES', 'molave ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '', '', '1', 0.00, 0.00, 0.00, 99, 'TVS-02', ''),
(109, '22', '-', 'Pison Ingersoll Rand NY', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '46', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'Pison Ingersoll Rand NY', ''),
(110, '20', '-', 'Backhoe zaxis 210 xx', '-', '-', 'orange', '', '', '', '', '-', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'InActive', 'Equipment', '', '', 'double entry', '4', 0.00, 0.00, 0.00, 0, 'Backhoe zaxis 210 xxx', ''),
(111, '22', '-', 'PISON SAKAI NRMM', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '3', 0.00, 0.00, 0.00, 0, 'PISON SAKAI NRMM	', ''),
(112, '32', '-', 'GRADER NRMM', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '3', 0.00, 0.00, 0.00, 0, 'GRADER NRMM', ''),
(113, '32', '-', 'PROVINCE GRADER', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '3', 6000.00, 0.00, 6000.00, 0, 'PROVINCE GRADER', ''),
(114, '37', 'KAP7206', 'Fortuner', '1GD5318810', 'MHFBA3FS8N1049307', '', '2023', '3800', '1689', 'ANGELITO AYAM', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '2026 PA', '', '', '1', 0.00, 0.00, 0.00, 6, 'Fortuner', '1001-00000715456'),
(115, '14', 'JAN3458', 'TM06', '8DC10-341035', 'S3FKB-10923', 'Blue', '2022', '26000', '13000', '', 'MABINI ST . MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '25', 'Active', 'Truck', 'NS', '', '', '4', 0.00, 0.00, 0.00, 8, 'TM06/Transit Mixer Fuso Blue', ''),
(116, '17', 'NONE', 'PL03 / PAY LOADER LONKING', 'NONE', 'NONE', 'YELLOW', '', '', '', 'LITO AYAM', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'PL03 / PAY LOADER LONKING		', ''),
(117, '26', 'NONE', 'BM05 / Bagger Mixer', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '2', 0.00, 0.00, 0.00, 0, 'BM05 / Bagger Mixer	', ''),
(118, '35', 'NFO8631', 'ED10', 'YCD4T321151TQ622N00284', 'LEZDB2CC7NF104379', 'White', '', '10000', '5000', 'CSTDC', '', '0', '0000-00-00', '0', '0000-00-00', '0', '143', 'Active', 'Truck', '2026 pa', '', '', '1', 0.00, 0.00, 0.00, 1, 'ED10 HOWO ELF DUMP TRUCK / SINOTRUK', '130100002020378'),
(119, '30', '-', 'Motor KLX Orange / Allan', 'LX950CEP78987', 'MH4LX150DDKP01373', '', '2012', '244', '122', 'ANGELITO AYAM', 'CULO MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '', '', '1', 0.00, 0.00, 0.00, 0, '', '093000000050109'),
(120, '30', 'J1566G    6', 'Motor  ADV', 'KF39E7033864', 'MH1KF3979MK033429', '', '2021', '273', '138', 'ANGELITO AYAM', 'CULO MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '2026 LANG SA, KAY GUBA PA', '', '', '1', 0.00, 0.00, 0.00, 0, '', '092000001045337'),
(121, '30', 'J1417G  7', 'Motor NMAX', 'G3L8E-0547756', 'PA0SG7710M0016153', '', '2021', '132', '62', 'ANGELITO AYAM', 'CULO MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', '', '', '', '1', 0.00, 0.00, 0.00, 0, '-', '092000001049812'),
(122, '19', '-', 'RR05 / PISON VOLVO 10T', '-', '-', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '2', 0.00, 0.00, 0.00, 0, 'RR05 / PISON VOLVO 10T', ''),
(123, '20', '-', 'BH09 Volvo 210B PRIME', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 732000.00, 411262.19, 320737.82, 0, 'BH09 Volvo 210B PRIME', ''),
(124, '32', 'NONE', 'MG01 / GREEDER SDLG', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '7', 1023000.00, 213459.31, 809540.69, 0, 'MG01 / GREEDER SDLG', ''),
(125, '20', '-', 'BH10 Bhoe Volvo', '-', '-', 'orange', '', '', '', '', 'molave', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '7', 1500.00, 267298.33, -265798.33, 0, 'BH10 Bhoe Volvo', ''),
(126, '20', '-', 'Bhoe Zaxis 200-3 NY', '', '', '', '', '', '', '', 'Molave', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'Bhoe Zaxis 200-3 NY', ''),
(127, '36', 'NONE', 'BONGGO SAN ISIDRO', '', '', 'WHITE', '', '', '', '', 'SAN ISIDRO', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '1', 0.00, 0.00, 0.00, 999, 'BONGGO SAN ISIDRO	', ''),
(128, '20', '-', 'BACK HOE CAT_MEO', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '7', 0.00, 0.00, 0.00, 0, 'BACK HOE CAT_MEO', ''),
(129, '26', 'NONE', 'BM04', 'NONE', 'NONE', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '2', 0.00, 0.00, 0.00, 0, 'BM04 / BAGGER MIXER', ''),
(130, '30', '-', 'TVS Junry pacinte', '0F5HK1100500', 'MD625N 5XK1H10', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Motor', 'no OR CR RCVE', '', '', '1', 0.00, 0.00, 0.00, 0, 'TVS Junry pacinte', ''),
(131, '20', '-', 'BH11/BHOE VOLVO WHEELTYPE 145EW', '-', '-', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '8-23-23 NAABOT', '2', 0.00, 1388433.34, -1388433.34, 0, 'BH11/BHOE VOLVO WHEELTYPE 145EW', '-'),
(132, '20', '-', 'BHOE PC-200 KOMATU NY', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'BHOE PC-200 KOMATU NY', ''),
(133, '18', 'FORKLIFT LONGKING', 'FL02', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'FL02 FORKLIFT LONGKING', ''),
(134, '20', 'BH12 Bhoe Volvo', 'BH12 Bhoe VolvoBH12 Bhoe Volvo', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 1500.00, 475868.24, -474368.24, 0, 'BH12 Bhoe VolvoBH12 Bhoe Volvo', ''),
(135, '38', 'AAR2454', 'BT03', '8DC9-306021', 'FV415P-510122', '', '1984', '24000', '12000', '', 'Zone 3 Misamis Oriental Regeon', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 4, 'BT03 / Ten Wheelers  w /Boom Truck', '0386-00000312732'),
(136, '', '-', 'BH13', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'BH13', ''),
(137, '2', 'MAA5994', 'MAA5994 MINI DUMP TRUCK', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '8', 0.00, 0.00, 0.00, 4, 'MAA5994 MINI DUMP TRUCK', ''),
(138, '2', 'NONE', 'Toto Dumingag Minidump', 'NONE', 'NONE', 'Blue', '', '', '', '', 'Dumingag', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '9', 0.00, 0.00, 0.00, 999, 'Toto Dumingag Minidump', 'NONE'),
(139, '20', '0', 'BACKHOE KUMATSU PC 200-4 ', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, '', ''),
(140, '20', '0', 'BHOE KUMATSU PC210', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 99, '', ''),
(141, '', 'BH14', 'BH14 BACKHOE', '', '', '', '', '', '', 'CITISTAR', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 4, '', ''),
(142, '20', '-', 'X BH04 X', 'None', 'none', '', '', '', '', 'ny/lito ', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '4', 0.00, 0.00, 0.00, 0, 'XXX', '-'),
(143, '20', '0', 'BH16 Volvo 290', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'BH16 Volvo 290', ''),
(144, '32', '0', 'GRADER-655', 'NONE', 'NONE', 'YELLOW', '2010', '0', '0', 'LGU MOLAVE', 'MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '292', 'Active', 'Equipment', '', '', '', '10', 0.00, 0.00, 0.00, 0, 'GRADER-655', ''),
(145, '11', 'JAR 3204', 'JAR 3204', '00', '0', 'GRAY', '0', '0', '0', '0', 'MOLAVE', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'WAY LABOT', '0', '0', '1', 0.00, 0.00, 0.00, 4, 'JAR 3204', '0'),
(146, '4', 'JAR3204', 'WINGVAN 01', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'kilid tambutso', '', '', '1', 0.00, 0.00, 0.00, 4, 'WV01', ''),
(147, '14', 'CCN 6781', 'NRMM MIXER 01', 'NONE', 'NONE', 'WHITE', '2010', '0', '0', 'NRMM', 'MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '299', 'Active', 'Truck', '', '', '', '4', 0.00, 0.00, 0.00, 1, 'NRMM MIXER 01', ''),
(148, '14', 'CDK 2654', 'NRMM MIXER 02', 'NONE', 'NONE', 'GREEN', '2010', '0', '0', 'NRMM', 'MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '300', 'Active', 'Truck', 'WALAY LABOT', '', '', '4', 0.00, 0.00, 0.00, 4, 'NRMM MIXER 02', ''),
(149, '4', 'CCE 1453', 'WINGVAN 2', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 3, 'WV 02', ''),
(150, '', '0', 'ADMIN UNIT', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '1', 0.00, 0.00, 0.00, 0, '', ''),
(151, '', '0', 'JNY UNIT', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Other', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'JNY UNIT', ''),
(152, '', 'SOUND SYSTEM', 'SOUND SYSTEM', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 999, '', ''),
(153, '14', 'KBC5937', 'TM07', '', 'LZZ5KL5D2RD176491', 'white', '2024', '27500', '13750', 'ASMI PARTS AND SERVISES, INC', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'MAY 1 - JULY 7, 2027', '', '', '4', 0.00, 0.00, 0.00, 7, 'TM07 / TRANSIT MIXER / Sinotruk / Howo T7S / White', ''),
(154, '14', 'KBC5938', 'TM08', '', 'LZZ5KL5D4RD176492', 'white', '2024', '27500', '13750', 'ASMI PARTS AND SERVISES, INC', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'JUN 1 2027 - AUG 7, 2027', '', '', '4', 0.00, 0.00, 0.00, 8, 'TM08 /  / TRANSIT MIXER / Sinotruk / Howo T7S / White', '101700008221928'),
(155, '13', 'CBB9806', 'WT04', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'WAY LABOT', '', '', '1', 0.00, 0.00, 0.00, 6, 'WT04', ''),
(156, '', 'STAR AUDIO', '_', '', '', '', '', '', '', '', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 999, '', ''),
(157, '29', 'NONE', 'SDG300S', 'NONE', 'NONE', '', '', '', '', '', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '143', 'Active', 'Other', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'SDG300S', 'NONE'),
(158, '40', 'KAR7577', 'RAIZE', '1KRA829106', 'MHKAA1BA7PJ105299', 'WHITE PEARL/ BLACK', '2024', '0', '0', 'LITO AYAM', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '7/15/2027', '0', '0', '11', 0.00, 0.00, 0.00, 7, 'RAIZE', '100123000691240'),
(159, '4', 'KBC 7699', 'WINGVAN 03', '', '', 'WHITE ', '', '', '', '', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', 'NS. NAA KILID TAMBUTSO', '', '', '1', 0.00, 0.00, 0.00, 9, 'WV 03', ''),
(160, '20', 'CCB 8298', 'BH17 / BACK HOE ZOOMLION', '30C3WDS10032 / Model YCF3065-T', '', 'GRAY/GREEN', '2025', '7.5', '', 'CSTDC', '9TH FLOOR UNIT D, TRIUMPH SQUA', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'BH17 / BACK HOE ZOOMLION', ''),
(161, '30', '5675 JR', 'MIO 01', '', '', 'WHITE PEARL/ BLACK', '', '', '', '', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '2', 0.00, 0.00, 0.00, 999, '', ''),
(162, '1', 'NONE', 'TD07 SINOTRUCK NX', '', 'LZZIELSD655349247', 'WHITE', ' 20205', '', '', '', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 999, 'TD07 SINOTRUCK NX', ''),
(163, '1', 'NONE', 'ED11 SINOTRUCK HOMAN H3', '', 'LEZAB1CB4SF135794', 'WHITE ', '2025', '', '', 'CITISTAR', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 999, 'ED11 SINOTRUCK HOMAN H3', ''),
(164, '20', 'NONE', 'BH CATERPILLAR 320 NY', '', '', '', '2025', '', '', '', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '4', 0.00, 0.00, 0.00, 0, 'BH CATERPILLAR 320 NY', ''),
(165, '11', 'MAQ2666', 'TM09', '8DC9409036', 'FV413J540097', '', '2018', '', '', 'CITISTAR', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 6, 'TM09', ''),
(166, '19', 'NONE', 'RR01 ADMIN VOLVO SD110B 10T', '', '', 'YELLOW', '2025', '', '', '', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '0', '', '7', 0.00, 0.00, 0.00, 0, 'RR01 CITISTAR', ''),
(167, '20', 'NONE', 'BH18 HITACHI ZAXIS 75', 'NONE', 'NONE', '', '', '', '', 'NONE', '', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Equipment', '', '', '', '1', 0.00, 0.00, 0.00, 0, 'BH18 HITACHI ZAXIS 75', 'NONE'),
(168, '', 'ACN 5655', 'CANTER ', '', '', 'orange', '', '', '', '', 'Molave, Zamboanga del Sur', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '1', 0.00, 0.00, 0.00, 5, '', ''),
(169, '39', 'CAY4606', 'MT02', '', '', 'SILVER', '2006', '', '', 'JDCO', 'MOLAVE ZDS', '0', '0000-00-00', '0', '0000-00-00', '0', '', 'Active', 'Truck', '', '', '', '2', 0.00, 0.00, 0.00, 6, 'MT02', '');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ins_inspection_detail`
--
ALTER TABLE `ins_inspection_detail`
  ADD PRIMARY KEY (`detail_id`),
  ADD KEY `insp_id` (`insp_id`),
  ADD KEY `item_id` (`item_id`);

--
-- Indexes for table `ins_inspection_finding`
--
ALTER TABLE `ins_inspection_finding`
  ADD PRIMARY KEY (`finding_id`),
  ADD KEY `insp_id` (`insp_id`),
  ADD KEY `detail_id` (`detail_id`),
  ADD KEY `resolved_by` (`resolved_by`);

--
-- Indexes for table `ins_inspection_header`
--
ALTER TABLE `ins_inspection_header`
  ADD PRIMARY KEY (`insp_id`),
  ADD KEY `inspector_id` (`inspector_id`),
  ADD KEY `rt_id` (`rt_id`),
  ADD KEY `reviewed_by` (`reviewed_by`);

--
-- Indexes for table `ins_inspection_item`
--
ALTER TABLE `ins_inspection_item`
  ADD PRIMARY KEY (`item_id`),
  ADD UNIQUE KEY `uq_item_code` (`item_code`);

--
-- Indexes for table `ins_inspector`
--
ALTER TABLE `ins_inspector`
  ADD PRIMARY KEY (`inspector_id`),
  ADD UNIQUE KEY `uq_username` (`username`);

--
-- Indexes for table `ins_inspector_unit`
--
ALTER TABLE `ins_inspector_unit`
  ADD PRIMARY KEY (`iu_id`),
  ADD KEY `inspector_id` (`inspector_id`),
  ADD KEY `assigned_by` (`assigned_by`);

--
-- Indexes for table `ins_report_type`
--
ALTER TABLE `ins_report_type`
  ADD PRIMARY KEY (`rt_id`);

--
-- Indexes for table `ins_unit_checklist`
--
ALTER TABLE `ins_unit_checklist`
  ADD PRIMARY KEY (`ucl_id`),
  ADD UNIQUE KEY `uq_unit_item` (`jny_unit_id`,`item_id`),
  ADD KEY `item_id` (`item_id`);

--
-- Indexes for table `jny_truck_equipment`
--
ALTER TABLE `jny_truck_equipment`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `plateModel` (`plateModel`) USING HASH;

--
-- Indexes for table `ins_attachment`
--
ALTER TABLE `ins_attachment`
  ADD PRIMARY KEY (`attachment_id`),
  ADD KEY `insp_id` (`insp_id`),
  ADD KEY `uploaded_by` (`uploaded_by`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ins_inspection_detail`
--
ALTER TABLE `ins_inspection_detail`
  MODIFY `detail_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `ins_inspection_finding`
--
ALTER TABLE `ins_inspection_finding`
  MODIFY `finding_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `ins_inspection_header`
--
ALTER TABLE `ins_inspection_header`
  MODIFY `insp_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `ins_inspection_item`
--
ALTER TABLE `ins_inspection_item`
  MODIFY `item_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT for table `ins_inspector`
--
ALTER TABLE `ins_inspector`
  MODIFY `inspector_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `ins_inspector_unit`
--
ALTER TABLE `ins_inspector_unit`
  MODIFY `iu_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `ins_report_type`
--
ALTER TABLE `ins_report_type`
  MODIFY `rt_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `ins_unit_checklist`
--
ALTER TABLE `ins_unit_checklist`
  MODIFY `ucl_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=27;

--
-- AUTO_INCREMENT for table `jny_truck_equipment`
--
ALTER TABLE `jny_truck_equipment`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=170;

--
-- AUTO_INCREMENT for table `ins_attachment`
--
ALTER TABLE `ins_attachment`
  MODIFY `attachment_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `ins_inspection_detail`
--
ALTER TABLE `ins_inspection_detail`
  ADD CONSTRAINT `ins_inspection_detail_ibfk_1` FOREIGN KEY (`insp_id`) REFERENCES `ins_inspection_header` (`insp_id`),
  ADD CONSTRAINT `ins_inspection_detail_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `ins_inspection_item` (`item_id`);

--
-- Constraints for table `ins_inspection_finding`
--
ALTER TABLE `ins_inspection_finding`
  ADD CONSTRAINT `ins_inspection_finding_ibfk_1` FOREIGN KEY (`insp_id`) REFERENCES `ins_inspection_header` (`insp_id`),
  ADD CONSTRAINT `ins_inspection_finding_ibfk_2` FOREIGN KEY (`detail_id`) REFERENCES `ins_inspection_detail` (`detail_id`),
  ADD CONSTRAINT `ins_inspection_finding_ibfk_3` FOREIGN KEY (`resolved_by`) REFERENCES `ins_inspector` (`inspector_id`);

--
-- Constraints for table `ins_inspection_header`
--
ALTER TABLE `ins_inspection_header`
  ADD CONSTRAINT `ins_inspection_header_ibfk_1` FOREIGN KEY (`inspector_id`) REFERENCES `ins_inspector` (`inspector_id`),
  ADD CONSTRAINT `ins_inspection_header_ibfk_2` FOREIGN KEY (`rt_id`) REFERENCES `ins_report_type` (`rt_id`),
  ADD CONSTRAINT `ins_inspection_header_ibfk_3` FOREIGN KEY (`reviewed_by`) REFERENCES `ins_inspector` (`inspector_id`);

--
-- Constraints for table `ins_inspector_unit`
--
ALTER TABLE `ins_inspector_unit`
  ADD CONSTRAINT `ins_inspector_unit_ibfk_1` FOREIGN KEY (`inspector_id`) REFERENCES `ins_inspector` (`inspector_id`),
  ADD CONSTRAINT `ins_inspector_unit_ibfk_2` FOREIGN KEY (`assigned_by`) REFERENCES `ins_inspector` (`inspector_id`);

--
-- Constraints for table `ins_unit_checklist`
--
ALTER TABLE `ins_unit_checklist`
  ADD CONSTRAINT `ins_unit_checklist_ibfk_1` FOREIGN KEY (`item_id`) REFERENCES `ins_inspection_item` (`item_id`);

--
-- Constraints for table `ins_attachment`
--
ALTER TABLE `ins_attachment`
  ADD CONSTRAINT `ins_attachment_ibfk_1` FOREIGN KEY (`insp_id`) REFERENCES `ins_inspection_header` (`insp_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `ins_attachment_ibfk_2` FOREIGN KEY (`uploaded_by`) REFERENCES `ins_inspector` (`inspector_id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
