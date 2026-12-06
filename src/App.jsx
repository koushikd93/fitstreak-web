import { useState, useEffect, useRef, useCallback } from "react";
import { buildPlan, reminderMinutes, formatTime, checkinTimes, hmToMin } from "./smartNotify.js";
import { dayData, effortOf, effortLabel, sleepScoreFor, sleepLabel, energyFor, energyLabel, energyColor, effortTarget, energyTweak, scoreHistory, sleepCoach, JOURNAL_TAGS, AUTO_TAGS, autoTagsFor, journalImpact, trainingStatus, walkingSteps, trendStats } from "./scores.js";

const FOOD_DB = [
  { name: "Idli (2 pieces)", cal: 130, protein: 4, carbs: 26, fat: 1, category: "breakfast", region: "South India" },
  { name: "Masala Dosa", cal: 206, protein: 5, carbs: 30, fat: 8, category: "breakfast", region: "South India" },
  { name: "Poha (1 plate)", cal: 180, protein: 4, carbs: 32, fat: 5, category: "breakfast", region: "Central India" },
  { name: "Aloo Paratha", cal: 300, protein: 7, carbs: 40, fat: 13, category: "breakfast", region: "North India" },
  { name: "Upma (1 bowl)", cal: 190, protein: 5, carbs: 28, fat: 7, category: "breakfast", region: "South India" },
  { name: "Chole Bhature (1 plate)", cal: 450, protein: 14, carbs: 55, fat: 20, category: "breakfast", region: "North India" },
  { name: "Puri Sabzi (3 puris)", cal: 380, protein: 9, carbs: 48, fat: 17, category: "breakfast", region: "North India" },
  { name: "Medu Vada (2 pieces)", cal: 220, protein: 8, carbs: 22, fat: 12, category: "breakfast", region: "South India" },
  { name: "Appam with Stew", cal: 250, protein: 6, carbs: 35, fat: 9, category: "breakfast", region: "Kerala" },
  { name: "Puttu & Kadala Curry", cal: 310, protein: 10, carbs: 45, fat: 10, category: "breakfast", region: "Kerala" },
  { name: "Pesarattu", cal: 150, protein: 8, carbs: 20, fat: 4, category: "breakfast", region: "Andhra Pradesh" },
  { name: "Thepla (2 pieces)", cal: 200, protein: 5, carbs: 28, fat: 8, category: "breakfast", region: "Gujarat" },
  { name: "Bread Omelette (2 eggs)", cal: 280, protein: 16, carbs: 24, fat: 14, category: "breakfast", region: "Pan India" },
  { name: "Momos Steamed (6 pcs)", cal: 210, protein: 10, carbs: 28, fat: 6, category: "breakfast", region: "Nepal/NE India" },
  { name: "Roti Tarkari (Nepal)", cal: 320, protein: 9, carbs: 42, fat: 12, category: "breakfast", region: "Nepal" },
  { name: "Hoppers + Egg (Sri Lanka)", cal: 220, protein: 9, carbs: 30, fat: 7, category: "breakfast", region: "Sri Lanka" },
  { name: "Plain Rice (1 cup)", cal: 206, protein: 4, carbs: 45, fat: 0.4, category: "lunch", region: "Pan India" },
  { name: "Rajma Chawal (1 plate)", cal: 420, protein: 16, carbs: 62, fat: 10, category: "lunch", region: "North India" },
  { name: "Chicken Biryani (1 plate)", cal: 490, protein: 28, carbs: 55, fat: 16, category: "lunch", region: "Hyderabad" },
  { name: "Veg Biryani (1 plate)", cal: 350, protein: 8, carbs: 52, fat: 12, category: "lunch", region: "Pan India" },
  { name: "Dal Rice (1 plate)", cal: 360, protein: 14, carbs: 55, fat: 7, category: "lunch", region: "Pan India" },
  { name: "Fish Curry Rice", cal: 400, protein: 24, carbs: 48, fat: 12, category: "lunch", region: "Bengal/Kerala" },
  { name: "Curd Rice (1 bowl)", cal: 230, protein: 7, carbs: 38, fat: 5, category: "lunch", region: "South India" },
  { name: "Sambar Rice", cal: 310, protein: 10, carbs: 50, fat: 6, category: "lunch", region: "South India" },
  { name: "Egg Curry + Rice", cal: 380, protein: 18, carbs: 48, fat: 12, category: "lunch", region: "Pan India" },
  { name: "Mutton Biryani (1 plate)", cal: 550, protein: 32, carbs: 55, fat: 20, category: "lunch", region: "Lucknow" },
  { name: "Khichdi (1 bowl)", cal: 220, protein: 8, carbs: 35, fat: 5, category: "lunch", region: "Pan India" },
  { name: "Chapati (2 pcs)", cal: 140, protein: 5, carbs: 28, fat: 1, category: "lunch", region: "Pan India" },
  { name: "Paneer Butter Masala", cal: 340, protein: 14, carbs: 12, fat: 26, category: "lunch", region: "North India" },
  { name: "Dal Makhani (1 bowl)", cal: 260, protein: 12, carbs: 30, fat: 10, category: "lunch", region: "Punjab" },
  { name: "Butter Chicken", cal: 440, protein: 30, carbs: 10, fat: 32, category: "lunch", region: "Punjab" },
  { name: "Palak Paneer", cal: 280, protein: 14, carbs: 10, fat: 20, category: "lunch", region: "North India" },
  { name: "Aloo Gobi (1 bowl)", cal: 180, protein: 4, carbs: 22, fat: 9, category: "lunch", region: "North India" },
  { name: "Mixed Veg Curry", cal: 160, protein: 4, carbs: 18, fat: 8, category: "lunch", region: "Pan India" },
  { name: "Kadai Chicken", cal: 380, protein: 28, carbs: 8, fat: 26, category: "lunch", region: "North India" },
  { name: "Tandoori Chicken (2 pcs)", cal: 260, protein: 32, carbs: 4, fat: 12, category: "lunch", region: "Punjab" },
  { name: "Naan (1 pc)", cal: 260, protein: 8, carbs: 42, fat: 6, category: "lunch", region: "North India" },
  { name: "Thali - Veg (full)", cal: 620, protein: 18, carbs: 85, fat: 22, category: "lunch", region: "Pan India" },
  { name: "Thali - Non Veg (full)", cal: 780, protein: 35, carbs: 80, fat: 30, category: "lunch", region: "Pan India" },
  { name: "Kottu Roti (Sri Lanka)", cal: 420, protein: 15, carbs: 45, fat: 18, category: "lunch", region: "Sri Lanka" },
  { name: "Hilsa Fish Curry (Bangladesh)", cal: 350, protein: 22, carbs: 8, fat: 26, category: "lunch", region: "Bangladesh" },
  { name: "Dal Bhat (Nepal)", cal: 480, protein: 16, carbs: 72, fat: 10, category: "lunch", region: "Nepal" },
  { name: "Bhutanese Red Rice", cal: 210, protein: 5, carbs: 44, fat: 1, category: "lunch", region: "Bhutan" },
  { name: "Samosa (1 pc)", cal: 150, protein: 3, carbs: 18, fat: 8, category: "snack", region: "Pan India" },
  { name: "Vada Pav", cal: 290, protein: 6, carbs: 36, fat: 14, category: "snack", region: "Mumbai" },
  { name: "Pani Puri (6 pcs)", cal: 180, protein: 3, carbs: 30, fat: 6, category: "snack", region: "Pan India" },
  { name: "Bhel Puri", cal: 200, protein: 4, carbs: 32, fat: 7, category: "snack", region: "Mumbai" },
  { name: "Pakora / Bhajiya (5 pcs)", cal: 250, protein: 5, carbs: 22, fat: 16, category: "snack", region: "Pan India" },
  { name: "Kachori (1 pc)", cal: 190, protein: 4, carbs: 22, fat: 10, category: "snack", region: "Rajasthan" },
  { name: "Dhokla (3 pcs)", cal: 140, protein: 5, carbs: 22, fat: 4, category: "snack", region: "Gujarat" },
  { name: "Roasted Makhana (1 cup)", cal: 90, protein: 3, carbs: 15, fat: 1, category: "snack", region: "Bihar" },
  { name: "Banana Chips (50g)", cal: 260, protein: 1, carbs: 30, fat: 16, category: "snack", region: "Kerala" },
  { name: "Murukku (50g)", cal: 230, protein: 4, carbs: 28, fat: 12, category: "snack", region: "South India" },
  { name: "Egg Puff (1 pc)", cal: 240, protein: 8, carbs: 20, fat: 14, category: "snack", region: "Pan India" },
  { name: "Momos Fried (6 pcs)", cal: 310, protein: 10, carbs: 30, fat: 16, category: "snack", region: "Nepal/NE India" },
  { name: "Sel Roti (Nepal)", cal: 180, protein: 3, carbs: 32, fat: 5, category: "snack", region: "Nepal" },
  { name: "Masala Chai (1 cup)", cal: 80, protein: 2, carbs: 12, fat: 3, category: "drink", region: "Pan India" },
  { name: "Lassi Sweet (1 glass)", cal: 220, protein: 6, carbs: 35, fat: 6, category: "drink", region: "Punjab" },
  { name: "Lassi Salted (1 glass)", cal: 120, protein: 6, carbs: 10, fat: 5, category: "drink", region: "Punjab" },
  { name: "Buttermilk / Chaas", cal: 40, protein: 2, carbs: 5, fat: 1, category: "drink", region: "Pan India" },
  { name: "Mango Lassi", cal: 260, protein: 6, carbs: 42, fat: 7, category: "drink", region: "Pan India" },
  { name: "Filter Coffee (1 cup)", cal: 100, protein: 3, carbs: 14, fat: 4, category: "drink", region: "South India" },
  { name: "Nimbu Pani", cal: 45, protein: 0, carbs: 12, fat: 0, category: "drink", region: "Pan India" },
  { name: "Coconut Water (1 glass)", cal: 45, protein: 1, carbs: 9, fat: 0, category: "drink", region: "Pan India" },
  { name: "Sugarcane Juice", cal: 180, protein: 0, carbs: 44, fat: 0, category: "drink", region: "Pan India" },
  { name: "Thandai (1 glass)", cal: 210, protein: 5, carbs: 30, fat: 8, category: "drink", region: "North India" },
  { name: "Jal Jeera (1 glass)", cal: 30, protein: 0, carbs: 7, fat: 0, category: "drink", region: "Pan India" },
  { name: "Gulab Jamun (2 pcs)", cal: 300, protein: 5, carbs: 42, fat: 12, category: "sweet", region: "Pan India" },
  { name: "Rasgulla (2 pcs)", cal: 230, protein: 5, carbs: 40, fat: 5, category: "sweet", region: "Bengal" },
  { name: "Jalebi (2 pcs)", cal: 250, protein: 2, carbs: 40, fat: 10, category: "sweet", region: "Pan India" },
  { name: "Laddu (1 pc)", cal: 180, protein: 3, carbs: 24, fat: 9, category: "sweet", region: "Pan India" },
  { name: "Halwa (1 bowl)", cal: 320, protein: 4, carbs: 42, fat: 16, category: "sweet", region: "Pan India" },
  { name: "Kheer / Payasam (1 bowl)", cal: 240, protein: 6, carbs: 38, fat: 8, category: "sweet", region: "Pan India" },
  { name: "Barfi (2 pcs)", cal: 200, protein: 4, carbs: 28, fat: 9, category: "sweet", region: "North India" },
  { name: "Sandesh (2 pcs)", cal: 160, protein: 5, carbs: 24, fat: 5, category: "sweet", region: "Bengal" },
  { name: "Mysore Pak (1 pc)", cal: 210, protein: 3, carbs: 22, fat: 13, category: "sweet", region: "Karnataka" },
  { name: "Banana (1 medium)", cal: 105, protein: 1, carbs: 27, fat: 0.4, category: "fruit", region: "Pan India" },
  { name: "Mango (1 cup sliced)", cal: 100, protein: 1, carbs: 25, fat: 0.6, category: "fruit", region: "Pan India" },
  { name: "Apple (1 medium)", cal: 95, protein: 0.5, carbs: 25, fat: 0.3, category: "fruit", region: "Pan India" },
  { name: "Papaya (1 cup)", cal: 62, protein: 1, carbs: 16, fat: 0.4, category: "fruit", region: "Pan India" },
  { name: "Guava (1 medium)", cal: 68, protein: 2.5, carbs: 14, fat: 1, category: "fruit", region: "Pan India" },
  { name: "Watermelon (1 cup)", cal: 46, protein: 1, carbs: 12, fat: 0.2, category: "fruit", region: "Pan India" },
  { name: "Pomegranate (1 cup)", cal: 144, protein: 3, carbs: 33, fat: 2, category: "fruit", region: "Pan India" },
  { name: "Chikoo / Sapota (1 pc)", cal: 83, protein: 0.4, carbs: 20, fat: 1, category: "fruit", region: "Pan India" },
  // North Indian Expanded
  { name: "Chole (1 bowl)", cal: 240, protein: 12, carbs: 32, fat: 8, category: "lunch", region: "North India" },
  { name: "Kadhi Pakora (1 bowl)", cal: 220, protein: 6, carbs: 18, fat: 14, category: "lunch", region: "North India" },
  { name: "Stuffed Paratha (1 pc)", cal: 260, protein: 6, carbs: 34, fat: 12, category: "breakfast", region: "North India" },
  { name: "Gobi Paratha (1 pc)", cal: 240, protein: 5, carbs: 32, fat: 11, category: "breakfast", region: "North India" },
  { name: "Paneer Tikka (6 pcs)", cal: 280, protein: 18, carbs: 8, fat: 20, category: "snack", region: "North India" },
  { name: "Baingan Bharta (1 bowl)", cal: 160, protein: 3, carbs: 14, fat: 10, category: "lunch", region: "North India" },
  { name: "Shahi Paneer", cal: 360, protein: 16, carbs: 14, fat: 28, category: "lunch", region: "North India" },
  { name: "Malai Kofta", cal: 400, protein: 12, carbs: 22, fat: 30, category: "lunch", region: "North India" },
  { name: "Chana Masala (1 bowl)", cal: 230, protein: 12, carbs: 34, fat: 6, category: "lunch", region: "North India" },
  { name: "Dahi Bhalla (3 pcs)", cal: 200, protein: 6, carbs: 28, fat: 8, category: "snack", region: "North India" },
  { name: "Kulcha (1 pc)", cal: 280, protein: 7, carbs: 44, fat: 8, category: "lunch", region: "Punjab" },
  { name: "Rumali Roti (1 pc)", cal: 120, protein: 4, carbs: 22, fat: 2, category: "lunch", region: "North India" },
  { name: "Rabdi (1 bowl)", cal: 280, protein: 8, carbs: 36, fat: 12, category: "sweet", region: "North India" },
  { name: "Matar Paneer (1 bowl)", cal: 300, protein: 14, carbs: 16, fat: 20, category: "lunch", region: "North India" },
  { name: "Dal Tadka (1 bowl)", cal: 200, protein: 10, carbs: 28, fat: 6, category: "lunch", region: "Pan India" },
  { name: "Jeera Rice (1 plate)", cal: 240, protein: 5, carbs: 46, fat: 4, category: "lunch", region: "Pan India" },
  // South Indian Expanded
  { name: "Rava Dosa", cal: 180, protein: 4, carbs: 26, fat: 7, category: "breakfast", region: "South India" },
  { name: "Uttapam (1 pc)", cal: 200, protein: 5, carbs: 30, fat: 6, category: "breakfast", region: "South India" },
  { name: "Bisi Bele Bath (1 plate)", cal: 340, protein: 10, carbs: 52, fat: 10, category: "lunch", region: "Karnataka" },
  { name: "Rasam (1 bowl)", cal: 60, protein: 2, carbs: 10, fat: 1, category: "lunch", region: "South India" },
  { name: "Coconut Chutney (2 tbsp)", cal: 50, protein: 1, carbs: 4, fat: 3, category: "snack", region: "South India" },
  { name: "Pongal (1 bowl)", cal: 260, protein: 8, carbs: 38, fat: 8, category: "breakfast", region: "Tamil Nadu" },
  { name: "Lemon Rice (1 plate)", cal: 280, protein: 5, carbs: 48, fat: 8, category: "lunch", region: "South India" },
  { name: "Tomato Rice (1 plate)", cal: 270, protein: 5, carbs: 46, fat: 7, category: "lunch", region: "South India" },
  { name: "Tamarind Rice (1 plate)", cal: 290, protein: 5, carbs: 50, fat: 8, category: "lunch", region: "South India" },
  { name: "Avial (1 bowl)", cal: 140, protein: 3, carbs: 12, fat: 9, category: "lunch", region: "Kerala" },
  { name: "Thoran (1 bowl)", cal: 120, protein: 3, carbs: 10, fat: 8, category: "lunch", region: "Kerala" },
  { name: "Kerala Fish Fry (2 pcs)", cal: 280, protein: 22, carbs: 10, fat: 18, category: "lunch", region: "Kerala" },
  { name: "Chicken 65 (6 pcs)", cal: 320, protein: 24, carbs: 12, fat: 20, category: "snack", region: "Andhra Pradesh" },
  { name: "Hyderabadi Haleem", cal: 350, protein: 20, carbs: 30, fat: 16, category: "lunch", region: "Hyderabad" },
  // Bihari / Eastern India
  { name: "Litti Chokha (2 pcs)", cal: 380, protein: 10, carbs: 52, fat: 14, category: "lunch", region: "Bihar" },
  { name: "Sattu Paratha (1 pc)", cal: 270, protein: 10, carbs: 36, fat: 10, category: "breakfast", region: "Bihar" },
  { name: "Sattu Sharbat (1 glass)", cal: 120, protein: 6, carbs: 20, fat: 2, category: "drink", region: "Bihar" },
  { name: "Thekua (3 pcs)", cal: 240, protein: 4, carbs: 36, fat: 10, category: "snack", region: "Bihar" },
  { name: "Chura Dahi (1 bowl)", cal: 280, protein: 6, carbs: 42, fat: 10, category: "breakfast", region: "Bihar" },
  { name: "Pua (2 pcs)", cal: 220, protein: 4, carbs: 30, fat: 10, category: "sweet", region: "Bihar" },
  { name: "Aloo Chokha (1 bowl)", cal: 160, protein: 3, carbs: 24, fat: 6, category: "lunch", region: "Bihar" },
  { name: "Machher Jhol (fish curry)", cal: 250, protein: 20, carbs: 10, fat: 14, category: "lunch", region: "Bengal" },
  { name: "Kosha Mangsho", cal: 380, protein: 28, carbs: 8, fat: 26, category: "lunch", region: "Bengal" },
  { name: "Shukto (1 bowl)", cal: 140, protein: 4, carbs: 16, fat: 7, category: "lunch", region: "Bengal" },
  { name: "Mishti Doi (1 bowl)", cal: 180, protein: 5, carbs: 28, fat: 5, category: "sweet", region: "Bengal" },
  { name: "Pitha (2 pcs)", cal: 200, protein: 3, carbs: 32, fat: 7, category: "sweet", region: "Assam/Bengal" },
  // Rajasthani / Gujarati
  { name: "Dal Baati Churma", cal: 520, protein: 14, carbs: 65, fat: 24, category: "lunch", region: "Rajasthan" },
  { name: "Gatte Ki Sabzi", cal: 240, protein: 8, carbs: 22, fat: 14, category: "lunch", region: "Rajasthan" },
  { name: "Ker Sangri", cal: 160, protein: 4, carbs: 18, fat: 8, category: "lunch", region: "Rajasthan" },
  { name: "Pyaaz Kachori (1 pc)", cal: 220, protein: 4, carbs: 26, fat: 12, category: "snack", region: "Rajasthan" },
  { name: "Ghevar (1 pc)", cal: 350, protein: 4, carbs: 48, fat: 16, category: "sweet", region: "Rajasthan" },
  { name: "Undhiyu (1 bowl)", cal: 280, protein: 8, carbs: 30, fat: 14, category: "lunch", region: "Gujarat" },
  { name: "Handvo (1 pc)", cal: 180, protein: 6, carbs: 24, fat: 7, category: "snack", region: "Gujarat" },
  { name: "Fafda Jalebi", cal: 340, protein: 6, carbs: 46, fat: 16, category: "breakfast", region: "Gujarat" },
  { name: "Khandvi (6 rolls)", cal: 150, protein: 5, carbs: 20, fat: 5, category: "snack", region: "Gujarat" },
  // NE India / Nepal / Sri Lanka / Bangladesh expanded
  { name: "Bamboo Shoot Curry", cal: 120, protein: 4, carbs: 12, fat: 6, category: "lunch", region: "NE India" },
  { name: "Pork with Axone", cal: 340, protein: 26, carbs: 6, fat: 24, category: "lunch", region: "Nagaland" },
  { name: "Thukpa (1 bowl)", cal: 280, protein: 12, carbs: 36, fat: 10, category: "lunch", region: "Nepal/Sikkim" },
  { name: "Gundruk Soup", cal: 60, protein: 3, carbs: 8, fat: 1, category: "lunch", region: "Nepal" },
  { name: "Yomari (2 pcs)", cal: 200, protein: 4, carbs: 34, fat: 6, category: "sweet", region: "Nepal" },
  { name: "Chatamari (1 pc)", cal: 220, protein: 8, carbs: 28, fat: 8, category: "lunch", region: "Nepal" },
  { name: "Panta Bhat (Bangladesh)", cal: 180, protein: 4, carbs: 38, fat: 1, category: "breakfast", region: "Bangladesh" },
  { name: "Beef Bhuna (Bangladesh)", cal: 380, protein: 30, carbs: 6, fat: 26, category: "lunch", region: "Bangladesh" },
  { name: "Pitha (Bangladesh, 2 pcs)", cal: 210, protein: 4, carbs: 34, fat: 7, category: "sweet", region: "Bangladesh" },
  { name: "Lamprais (Sri Lanka)", cal: 580, protein: 22, carbs: 65, fat: 24, category: "lunch", region: "Sri Lanka" },
  { name: "Kiribath (Sri Lanka)", cal: 240, protein: 5, carbs: 36, fat: 9, category: "breakfast", region: "Sri Lanka" },
  { name: "Watalappam (Sri Lanka)", cal: 260, protein: 6, carbs: 38, fat: 10, category: "sweet", region: "Sri Lanka" },
  { name: "Ema Datshi (Bhutan)", cal: 200, protein: 8, carbs: 12, fat: 14, category: "lunch", region: "Bhutan" },
  // Street Food
  { name: "Pav Bhaji (1 plate)", cal: 400, protein: 10, carbs: 52, fat: 18, category: "snack", region: "Mumbai" },
  { name: "Dabeli (1 pc)", cal: 200, protein: 4, carbs: 28, fat: 8, category: "snack", region: "Gujarat" },
  { name: "Aloo Tikki (2 pcs)", cal: 220, protein: 5, carbs: 30, fat: 10, category: "snack", region: "North India" },
  { name: "Chole Tikki", cal: 300, protein: 10, carbs: 38, fat: 13, category: "snack", region: "Delhi" },
  { name: "Dahi Puri (6 pcs)", cal: 220, protein: 5, carbs: 32, fat: 8, category: "snack", region: "Mumbai" },
  { name: "Misal Pav", cal: 350, protein: 12, carbs: 44, fat: 14, category: "breakfast", region: "Maharashtra" },
  { name: "Poha Jalebi", cal: 320, protein: 5, carbs: 52, fat: 11, category: "breakfast", region: "Madhya Pradesh" },
  { name: "Frankie / Kathi Roll", cal: 350, protein: 14, carbs: 36, fat: 16, category: "snack", region: "Kolkata" },
  { name: "Chaat Papdi", cal: 180, protein: 4, carbs: 26, fat: 7, category: "snack", region: "Pan India" },
  // Protein foods
  { name: "Boiled Eggs (2 pcs)", cal: 140, protein: 12, carbs: 1, fat: 10, category: "snack", region: "Pan India" },
  { name: "Paneer (100g raw)", cal: 260, protein: 18, carbs: 3, fat: 20, category: "snack", region: "Pan India" },
  { name: "Soya Chunks (1 cup cooked)", cal: 170, protein: 26, carbs: 10, fat: 2, category: "lunch", region: "Pan India" },
  { name: "Sprouts Chaat (1 bowl)", cal: 150, protein: 10, carbs: 22, fat: 3, category: "snack", region: "Pan India" },
  { name: "Chicken Breast Grilled (150g)", cal: 230, protein: 35, carbs: 0, fat: 10, category: "lunch", region: "Pan India" },
  { name: "Fish Tikka (4 pcs)", cal: 200, protein: 28, carbs: 4, fat: 8, category: "snack", region: "Pan India" },
  { name: "Mutton Keema (1 bowl)", cal: 320, protein: 24, carbs: 6, fat: 22, category: "lunch", region: "North India" },
  { name: "Egg Bhurji (2 eggs)", cal: 200, protein: 14, carbs: 4, fat: 14, category: "breakfast", region: "Pan India" },
  { name: "Greek Yogurt (1 cup)", cal: 130, protein: 12, carbs: 8, fat: 5, category: "snack", region: "Pan India" },
  { name: "Peanut Butter Toast (1 pc)", cal: 240, protein: 8, carbs: 24, fat: 14, category: "breakfast", region: "Pan India" },
  { name: "Whey Protein Shake", cal: 120, protein: 24, carbs: 3, fat: 1, category: "drink", region: "Pan India" },
  // Common additions
  { name: "Ghee (1 tbsp)", cal: 120, protein: 0, carbs: 0, fat: 14, category: "snack", region: "Pan India" },
  { name: "Pickle / Achar (1 tbsp)", cal: 30, protein: 0, carbs: 4, fat: 2, category: "snack", region: "Pan India" },
  { name: "Papad Roasted (1 pc)", cal: 40, protein: 2, carbs: 6, fat: 1, category: "snack", region: "Pan India" },
  { name: "Papad Fried (1 pc)", cal: 80, protein: 2, carbs: 6, fat: 5, category: "snack", region: "Pan India" },
  { name: "Raita (1 bowl)", cal: 90, protein: 4, carbs: 8, fat: 4, category: "lunch", region: "Pan India" },
  { name: "Green Salad (1 bowl)", cal: 35, protein: 2, carbs: 6, fat: 0.5, category: "lunch", region: "Pan India" },
  // More fruits
  { name: "Grapes (1 cup)", cal: 104, protein: 1, carbs: 27, fat: 0.2, category: "fruit", region: "Pan India" },
  { name: "Pineapple (1 cup)", cal: 82, protein: 1, carbs: 22, fat: 0.2, category: "fruit", region: "Pan India" },
  { name: "Jackfruit (1 cup)", cal: 155, protein: 3, carbs: 38, fat: 1, category: "fruit", region: "South India" },
  { name: "Litchi (10 pcs)", cal: 66, protein: 1, carbs: 17, fat: 0.4, category: "fruit", region: "Pan India" },
  { name: "Jamun (1 cup)", cal: 62, protein: 1, carbs: 14, fat: 0.3, category: "fruit", region: "Pan India" },
  { name: "Sitaphal / Custard Apple (1 pc)", cal: 136, protein: 2, carbs: 34, fat: 0.6, category: "fruit", region: "Pan India" },
  { name: "Amla / Indian Gooseberry (2 pcs)", cal: 30, protein: 0.5, carbs: 7, fat: 0.1, category: "fruit", region: "Pan India" },
  // More drinks
  { name: "Badam Milk (1 glass)", cal: 200, protein: 7, carbs: 26, fat: 8, category: "drink", region: "Pan India" },
  { name: "Haldi Doodh / Turmeric Milk", cal: 150, protein: 5, carbs: 18, fat: 6, category: "drink", region: "Pan India" },
  { name: "Aam Panna (1 glass)", cal: 90, protein: 0, carbs: 22, fat: 0, category: "drink", region: "North India" },
  { name: "Rooh Afza (1 glass)", cal: 130, protein: 0, carbs: 32, fat: 0, category: "drink", region: "Pan India" },
  { name: "Kanji (1 glass)", cal: 40, protein: 1, carbs: 8, fat: 0, category: "drink", region: "North India" },
  { name: "Solkadhi (1 glass)", cal: 60, protein: 1, carbs: 6, fat: 3, category: "drink", region: "Maharashtra" },
  { name: "Black Coffee (1 cup)", cal: 5, protein: 0, carbs: 1, fat: 0, category: "drink", region: "Pan India" },
  { name: "Green Tea (1 cup)", cal: 2, protein: 0, carbs: 0, fat: 0, category: "drink", region: "Pan India" },
  // More sweets
  { name: "Rasmalai (2 pcs)", cal: 270, protein: 8, carbs: 34, fat: 12, category: "sweet", region: "Bengal" },
  { name: "Kaju Katli (2 pcs)", cal: 200, protein: 4, carbs: 24, fat: 10, category: "sweet", region: "Pan India" },
  { name: "Peda (2 pcs)", cal: 160, protein: 4, carbs: 22, fat: 6, category: "sweet", region: "Pan India" },
  { name: "Malpua (2 pcs)", cal: 300, protein: 5, carbs: 40, fat: 14, category: "sweet", region: "Bihar/Bengal" },
  { name: "Phirni (1 bowl)", cal: 200, protein: 4, carbs: 32, fat: 6, category: "sweet", region: "North India" },
  { name: "Kulfi (1 stick)", cal: 160, protein: 4, carbs: 20, fat: 7, category: "sweet", region: "Pan India" },
  { name: "Imarti (1 pc)", cal: 150, protein: 2, carbs: 24, fat: 6, category: "sweet", region: "North India" },
];

const WORKOUTS_DB = [
  { id:1,name:"HIIT Inferno",type:"hiit",duration:15,difficulty:"intermediate",equipment:"bodyweight",xp:80,exercises:[{name:"Jumping Jacks",sets:3,reps:20,rest:15,tip:"Land softly on your feet",anim:"jj"},{name:"Burpees",sets:3,reps:10,rest:20,tip:"Keep core tight through the jump",anim:"burpee"},{name:"Mountain Climbers",sets:3,reps:20,rest:15,tip:"Drive knees to chest rapidly",anim:"mc"},{name:"High Knees",sets:3,reps:30,rest:15,tip:"Pump your arms for momentum",anim:"hk"},{name:"Squat Jumps",sets:3,reps:12,rest:20,tip:"Explode up, land in squat",anim:"squat"}]},
  { id:2,name:"Push-Up Mastery",type:"strength",duration:10,difficulty:"beginner",equipment:"bodyweight",xp:60,exercises:[{name:"Wall Push-Ups",sets:3,reps:15,rest:15,tip:"Keep body straight",anim:"pu"},{name:"Knee Push-Ups",sets:3,reps:12,rest:20,tip:"Lower chest to floor",anim:"pu"},{name:"Standard Push-Ups",sets:3,reps:8,rest:25,tip:"Elbows at 45 degrees",anim:"pu"},{name:"Diamond Push-Ups",sets:2,reps:6,rest:30,tip:"Diamond hand shape",anim:"pu"},{name:"Wide Push-Ups",sets:3,reps:10,rest:20,tip:"Hands wider than shoulders",anim:"pu"}]},
  { id:3,name:"Core Destroyer",type:"strength",duration:12,difficulty:"intermediate",equipment:"bodyweight",xp:70,exercises:[{name:"Plank Hold",sets:3,reps:"30s",rest:15,tip:"Squeeze glutes and brace core",anim:"plank"},{name:"Bicycle Crunches",sets:3,reps:20,rest:15,tip:"Elbow to opposite knee",anim:"crunch"},{name:"Leg Raises",sets:3,reps:12,rest:20,tip:"Lower back pressed to floor",anim:"jj"},{name:"Russian Twists",sets:3,reps:20,rest:15,tip:"Rotate from the torso",anim:"yoga"},{name:"Flutter Kicks",sets:3,reps:30,rest:15,tip:"Legs 6 inches off ground",anim:"mc"}]},
  { id:4,name:"Leg Day Express",type:"strength",duration:15,difficulty:"beginner",equipment:"bodyweight",xp:75,exercises:[{name:"Bodyweight Squats",sets:4,reps:15,rest:15,tip:"Push knees out over toes",anim:"squat"},{name:"Lunges",sets:3,reps:12,rest:20,tip:"Front knee over ankle",anim:"hk"},{name:"Glute Bridges",sets:3,reps:15,rest:15,tip:"Squeeze glutes at top",anim:"plank"},{name:"Calf Raises",sets:3,reps:20,rest:10,tip:"Full range of motion",anim:"squat"},{name:"Wall Sit",sets:3,reps:"30s",rest:20,tip:"Thighs parallel to ground",anim:"plank"}]},
  { id:5,name:"Zen Flow",type:"flexibility",duration:10,difficulty:"beginner",equipment:"bodyweight",xp:50,exercises:[{name:"Cat-Cow Stretch",sets:1,reps:10,rest:5,tip:"Sync with breath",anim:"yoga"},{name:"Downward Dog",sets:1,reps:"30s",rest:5,tip:"Heels toward floor",anim:"yoga"},{name:"Pigeon Pose",sets:1,reps:"30s",rest:5,tip:"Keep hips square",anim:"yoga"},{name:"Forward Fold",sets:1,reps:"45s",rest:5,tip:"Hinge at hips",anim:"yoga"},{name:"Child's Pose",sets:1,reps:"60s",rest:0,tip:"Breathe deeply",anim:"yoga"}]},
  { id:6,name:"Cardio Blitz",type:"hiit",duration:20,difficulty:"advanced",equipment:"bodyweight",xp:100,exercises:[{name:"Burpee Tuck Jumps",sets:4,reps:8,rest:20,tip:"Tuck knees at peak",anim:"burpee"},{name:"Speed Skaters",sets:4,reps:20,rest:15,tip:"Land softly",anim:"hk"},{name:"Plyo Lunges",sets:4,reps:16,rest:20,tip:"Switch legs mid-air",anim:"hk"},{name:"Bear Crawl",sets:3,reps:"20s",rest:20,tip:"Keep hips low",anim:"mc"},{name:"Star Jumps",sets:4,reps:12,rest:15,tip:"Fully extend",anim:"jj"}]},
  { id:7,name:"Morning Energizer",type:"hiit",duration:7,difficulty:"beginner",equipment:"bodyweight",xp:40,exercises:[{name:"Arm Circles",sets:2,reps:20,rest:10,tip:"Big circles, then small",anim:"jj"},{name:"Toe Touches",sets:2,reps:15,rest:10,tip:"Bend at hips",anim:"yoga"},{name:"Marching in Place",sets:2,reps:30,rest:10,tip:"Lift knees high",anim:"hk"},{name:"Jumping Jacks",sets:2,reps:20,rest:15,tip:"Stay light on feet",anim:"jj"}]},
  { id:8,name:"Six-Pack Challenge",type:"strength",duration:15,difficulty:"intermediate",equipment:"bodyweight",xp:85,exercises:[{name:"Sit-Ups",sets:3,reps:20,rest:15,tip:"Engage core, not neck",anim:"crunch"},{name:"Reverse Crunches",sets:3,reps:15,rest:15,tip:"Lift hips toward ceiling",anim:"crunch"},{name:"Side Plank Left",sets:2,reps:"30s",rest:10,tip:"Hips up, body straight",anim:"plank"},{name:"Side Plank Right",sets:2,reps:"30s",rest:10,tip:"Hips up, body straight",anim:"plank"},{name:"V-Ups",sets:3,reps:12,rest:20,tip:"Touch toes at top",anim:"crunch"},{name:"Mountain Climbers",sets:3,reps:30,rest:15,tip:"Fast pace",anim:"mc"}]},
  { id:9,name:"Glute Builder",type:"strength",duration:18,difficulty:"intermediate",equipment:"bodyweight",xp:90,exercises:[{name:"Sumo Squats",sets:4,reps:15,rest:15,tip:"Toes pointed out",anim:"squat"},{name:"Reverse Lunges",sets:3,reps:12,rest:20,tip:"Step back, drop knee",anim:"lunge"},{name:"Single Leg Glute Bridge",sets:3,reps:12,rest:15,tip:"Squeeze at the top",anim:"bridge"},{name:"Donkey Kicks",sets:3,reps:15,rest:10,tip:"Foot to ceiling",anim:"bridge"},{name:"Fire Hydrants",sets:3,reps:12,rest:10,tip:"Hip out to side",anim:"bridge"},{name:"Glute Bridges",sets:3,reps:20,rest:15,tip:"Drive through heels",anim:"bridge"}]},
  { id:10,name:"Tabata Torch",type:"hiit",duration:8,difficulty:"advanced",equipment:"bodyweight",xp:75,exercises:[{name:"Burpees",sets:4,reps:"20s",rest:10,tip:"Maximum effort",anim:"burpee"},{name:"Squat Jumps",sets:4,reps:"20s",rest:10,tip:"Explode up",anim:"squat"},{name:"Push-Ups",sets:4,reps:"20s",rest:10,tip:"As many as possible",anim:"pu"},{name:"Mountain Climbers",sets:4,reps:"20s",rest:10,tip:"Fast feet",anim:"mc"}]},
  { id:11,name:"Beginner Full Body",type:"strength",duration:12,difficulty:"beginner",equipment:"bodyweight",xp:55,exercises:[{name:"Bodyweight Squats",sets:2,reps:10,rest:20,tip:"Sit back into heels",anim:"squat"},{name:"Knee Push-Ups",sets:2,reps:8,rest:20,tip:"Body straight from knees",anim:"pu"},{name:"Glute Bridges",sets:2,reps:12,rest:15,tip:"Lift hips high",anim:"bridge"},{name:"Plank Hold",sets:2,reps:"20s",rest:15,tip:"Don't let hips sag",anim:"plank"},{name:"Marching in Place",sets:2,reps:30,rest:10,tip:"Knees to waist",anim:"hk"}]},
  { id:12,name:"Lower Body Burn",type:"strength",duration:20,difficulty:"intermediate",equipment:"bodyweight",xp:95,exercises:[{name:"Bodyweight Squats",sets:4,reps:20,rest:20,tip:"Full depth",anim:"squat"},{name:"Forward Lunges",sets:3,reps:12,rest:20,tip:"Each leg",anim:"lunge"},{name:"Bulgarian Split Squat",sets:3,reps:10,rest:20,tip:"Back foot elevated",anim:"lunge"},{name:"Curtsy Lunges",sets:3,reps:12,rest:15,tip:"Cross behind",anim:"lunge"},{name:"Wall Sit",sets:2,reps:"45s",rest:30,tip:"Thighs parallel",anim:"plank"},{name:"Calf Raises",sets:3,reps:25,rest:10,tip:"Up on toes",anim:"squat"}]},
  { id:13,name:"Total Body HIIT",type:"hiit",duration:25,difficulty:"advanced",equipment:"bodyweight",xp:120,exercises:[{name:"Jumping Jacks",sets:3,reps:30,rest:15,tip:"Warm up pace",anim:"jj"},{name:"Burpees",sets:4,reps:12,rest:20,tip:"Full body extension",anim:"burpee"},{name:"Push-Ups",sets:3,reps:15,rest:20,tip:"Chest to floor",anim:"pu"},{name:"Squat Jumps",sets:4,reps:15,rest:20,tip:"Land soft",anim:"squat"},{name:"Mountain Climbers",sets:3,reps:40,rest:15,tip:"Knees to chest",anim:"mc"},{name:"Plank to Push-Up",sets:3,reps:10,rest:20,tip:"Up up, down down",anim:"pu"}]},
  { id:14,name:"Yoga Power Flow",type:"flexibility",duration:20,difficulty:"intermediate",equipment:"bodyweight",xp:70,exercises:[{name:"Sun Salutation A",sets:3,reps:5,rest:10,tip:"Flow with breath",anim:"yoga"},{name:"Warrior I",sets:2,reps:"45s",rest:5,tip:"Both legs",anim:"yoga"},{name:"Warrior II",sets:2,reps:"45s",rest:5,tip:"Hips open",anim:"yoga"},{name:"Triangle Pose",sets:2,reps:"30s",rest:5,tip:"Both sides",anim:"yoga"},{name:"Crow Pose",sets:2,reps:"15s",rest:10,tip:"Knees on triceps",anim:"yoga"},{name:"Savasana",sets:1,reps:"120s",rest:0,tip:"Total relaxation",anim:"yoga"}]},
  { id:15,name:"Quick Sweat",type:"hiit",duration:5,difficulty:"beginner",equipment:"bodyweight",xp:30,exercises:[{name:"Jumping Jacks",sets:1,reps:30,rest:10,tip:"Steady pace",anim:"jj"},{name:"High Knees",sets:1,reps:30,rest:10,tip:"Knees up high",anim:"hk"},{name:"Squats",sets:1,reps:15,rest:10,tip:"Full range",anim:"squat"},{name:"Push-Ups",sets:1,reps:10,rest:10,tip:"Modify if needed",anim:"pu"}]},
  { id:16,name:"Arm Sculptor",type:"strength",duration:15,difficulty:"intermediate",equipment:"bodyweight",xp:75,exercises:[{name:"Standard Push-Ups",sets:3,reps:12,rest:20,tip:"Slow and controlled",anim:"pu"},{name:"Diamond Push-Ups",sets:3,reps:8,rest:25,tip:"Triceps focus",anim:"pu"},{name:"Pike Push-Ups",sets:3,reps:10,rest:20,tip:"Shoulders work",anim:"pu"},{name:"Tricep Dips",sets:3,reps:12,rest:20,tip:"Use a chair/edge",anim:"pu"},{name:"Plank Up-Downs",sets:3,reps:10,rest:15,tip:"Forearm to hand",anim:"plank"}]},
  { id:17,name:"Bedtime Stretch",type:"flexibility",duration:8,difficulty:"beginner",equipment:"bodyweight",xp:35,exercises:[{name:"Neck Rolls",sets:2,reps:5,rest:5,tip:"Each direction",anim:"yoga"},{name:"Shoulder Rolls",sets:2,reps:10,rest:5,tip:"Slow and deep",anim:"yoga"},{name:"Spinal Twist",sets:2,reps:"30s",rest:5,tip:"Both sides",anim:"yoga"},{name:"Hamstring Stretch",sets:2,reps:"30s",rest:5,tip:"Each leg",anim:"yoga"},{name:"Child's Pose",sets:1,reps:"60s",rest:0,tip:"Deep breathing",anim:"yoga"}]},
  { id:18,name:"Plank Power",type:"strength",duration:10,difficulty:"intermediate",equipment:"bodyweight",xp:60,exercises:[{name:"Standard Plank",sets:3,reps:"45s",rest:20,tip:"Body straight line",anim:"plank"},{name:"Side Plank Left",sets:2,reps:"30s",rest:15,tip:"Stack feet",anim:"plank"},{name:"Side Plank Right",sets:2,reps:"30s",rest:15,tip:"Stack feet",anim:"plank"},{name:"Plank Shoulder Taps",sets:3,reps:20,rest:15,tip:"Hips stable",anim:"plank"},{name:"Forearm Plank",sets:3,reps:"40s",rest:20,tip:"Elbows under shoulders",anim:"plank"}]},
  // More Beginner workouts
  { id:19,name:"Walking Warm-Up",type:"hiit",duration:5,difficulty:"beginner",equipment:"bodyweight",xp:25,exercises:[{name:"March in Place",sets:2,reps:30,rest:10,tip:"Lift knees high",anim:"hk"},{name:"Arm Swings",sets:2,reps:20,rest:10,tip:"Swing across chest",anim:"jj"},{name:"Side Steps",sets:2,reps:20,rest:10,tip:"Stay light on toes",anim:"hk"},{name:"Toe Touches",sets:2,reps:10,rest:10,tip:"Bend at hips",anim:"yoga"}]},
  { id:20,name:"Gentle Core",type:"strength",duration:8,difficulty:"beginner",equipment:"bodyweight",xp:35,exercises:[{name:"Dead Bug",sets:2,reps:10,rest:15,tip:"Lower back flat",anim:"bridge"},{name:"Bird Dog",sets:2,reps:10,rest:15,tip:"Opposite arm and leg",anim:"plank"},{name:"Glute Bridges",sets:2,reps:12,rest:15,tip:"Squeeze glutes",anim:"bridge"},{name:"Modified Plank",sets:2,reps:"20s",rest:15,tip:"On knees is fine",anim:"plank"}]},
  { id:21,name:"Stretchy Start",type:"flexibility",duration:10,difficulty:"beginner",equipment:"bodyweight",xp:30,exercises:[{name:"Neck Circles",sets:2,reps:8,rest:5,tip:"Slow circles",anim:"yoga"},{name:"Shoulder Rolls",sets:2,reps:10,rest:5,tip:"Forward then back",anim:"yoga"},{name:"Hip Circles",sets:2,reps:8,rest:5,tip:"Hands on hips",anim:"yoga"},{name:"Standing Quad Stretch",sets:2,reps:"20s",rest:5,tip:"Each leg",anim:"yoga"},{name:"Cat-Cow",sets:2,reps:8,rest:5,tip:"Breathe with movement",anim:"yoga"}]},
  { id:22,name:"Easy Cardio",type:"hiit",duration:10,difficulty:"beginner",equipment:"bodyweight",xp:40,exercises:[{name:"Marching",sets:3,reps:30,rest:15,tip:"Pump arms",anim:"hk"},{name:"Step Jacks",sets:3,reps:20,rest:15,tip:"Like jumping jacks but step",anim:"jj"},{name:"Knee Raises",sets:3,reps:20,rest:15,tip:"Alternate legs",anim:"hk"},{name:"Arm Punches",sets:3,reps:30,rest:15,tip:"Jab, cross, repeat",anim:"pu"}]},
  { id:23,name:"Chair Workout",type:"strength",duration:10,difficulty:"beginner",equipment:"bodyweight",xp:45,exercises:[{name:"Seated Leg Raises",sets:3,reps:12,rest:15,tip:"Sit on edge of chair",anim:"crunch"},{name:"Chair Squats",sets:3,reps:10,rest:15,tip:"Touch chair then stand",anim:"squat"},{name:"Incline Push-Ups",sets:3,reps:8,rest:20,tip:"Hands on chair seat",anim:"pu"},{name:"Tricep Dips",sets:3,reps:8,rest:20,tip:"Hands on chair edge",anim:"pu"},{name:"Step-Ups",sets:3,reps:10,rest:15,tip:"Each leg, use chair",anim:"lunge"}]},
  // More Intermediate workouts
  { id:24,name:"Athletic Circuit",type:"hiit",duration:20,difficulty:"intermediate",equipment:"bodyweight",xp:90,exercises:[{name:"High Knees",sets:4,reps:30,rest:15,tip:"Pump arms fast",anim:"hk"},{name:"Push-Ups",sets:3,reps:15,rest:20,tip:"Full range",anim:"pu"},{name:"Jump Squats",sets:3,reps:15,rest:20,tip:"Land soft",anim:"squat"},{name:"Bicycle Crunches",sets:3,reps:24,rest:15,tip:"Slow and controlled",anim:"crunch"},{name:"Lunges",sets:3,reps:16,rest:20,tip:"Alternate legs",anim:"lunge"},{name:"Burpees",sets:3,reps:8,rest:25,tip:"Full extension",anim:"burpee"}]},
  { id:25,name:"Chest & Triceps",type:"strength",duration:15,difficulty:"intermediate",equipment:"bodyweight",xp:80,exercises:[{name:"Standard Push-Ups",sets:4,reps:12,rest:20,tip:"Chest to floor",anim:"pu"},{name:"Close-Grip Push-Ups",sets:3,reps:10,rest:20,tip:"Hands together",anim:"pu"},{name:"Wide Push-Ups",sets:3,reps:12,rest:20,tip:"Hands wide",anim:"pu"},{name:"Tricep Dips",sets:3,reps:12,rest:20,tip:"On chair or bench",anim:"pu"},{name:"Diamond Push-Ups",sets:3,reps:8,rest:25,tip:"Triangle hands",anim:"pu"}]},
  { id:26,name:"Functional Fitness",type:"strength",duration:18,difficulty:"intermediate",equipment:"bodyweight",xp:85,exercises:[{name:"Bear Crawl",sets:3,reps:"20s",rest:20,tip:"Stay low",anim:"mc"},{name:"Crab Walk",sets:3,reps:"20s",rest:20,tip:"Hips high",anim:"bridge"},{name:"Inchworms",sets:3,reps:8,rest:20,tip:"Walk hands out",anim:"plank"},{name:"Single Leg Deadlift",sets:3,reps:10,rest:20,tip:"Each leg",anim:"yoga"},{name:"Pistol Squat Assist",sets:3,reps:6,rest:25,tip:"Hold wall",anim:"squat"}]},
  { id:27,name:"Cardio Kickboxing",type:"hiit",duration:15,difficulty:"intermediate",equipment:"bodyweight",xp:80,exercises:[{name:"Jab-Cross Combo",sets:4,reps:20,rest:15,tip:"Rotate hips",anim:"pu"},{name:"Front Kicks",sets:3,reps:16,rest:15,tip:"Alternate legs",anim:"hk"},{name:"Uppercuts",sets:3,reps:20,rest:15,tip:"Drive from legs",anim:"pu"},{name:"Knee Strikes",sets:3,reps:16,rest:15,tip:"Pull hands down",anim:"hk"},{name:"Bob and Weave",sets:3,reps:20,rest:15,tip:"Duck and move",anim:"squat"}]},
  // More Advanced workouts
  { id:28,name:"Beast Mode HIIT",type:"hiit",duration:25,difficulty:"advanced",equipment:"bodyweight",xp:130,exercises:[{name:"Burpee Broad Jumps",sets:4,reps:8,rest:20,tip:"Jump forward",anim:"burpee"},{name:"Clapping Push-Ups",sets:3,reps:10,rest:25,tip:"Explosive push",anim:"pu"},{name:"Tuck Jumps",sets:4,reps:12,rest:20,tip:"Knees to chest",anim:"squat"},{name:"Mountain Climbers",sets:4,reps:40,rest:15,tip:"Fast and low",anim:"mc"},{name:"Pike Push-Ups",sets:3,reps:12,rest:25,tip:"Hips high, head to floor",anim:"pu"},{name:"Star Jumps",sets:4,reps:15,rest:15,tip:"Full extension",anim:"jj"}]},
  { id:29,name:"Warrior Strength",type:"strength",duration:30,difficulty:"advanced",equipment:"bodyweight",xp:140,exercises:[{name:"Archer Push-Ups",sets:3,reps:8,rest:25,tip:"Extend one arm wide",anim:"pu"},{name:"Pistol Squats",sets:3,reps:6,rest:30,tip:"One leg, full depth",anim:"squat"},{name:"Handstand Hold",sets:3,reps:"20s",rest:30,tip:"Against wall",anim:"plank"},{name:"Dragon Flag",sets:3,reps:5,rest:30,tip:"Control the negative",anim:"crunch"},{name:"L-Sit Hold",sets:3,reps:"15s",rest:25,tip:"On dip bars or floor",anim:"plank"},{name:"One-Arm Push-Up Neg",sets:3,reps:4,rest:30,tip:"Slow down only",anim:"pu"}]},
  { id:30,name:"Sprint Intervals",type:"hiit",duration:15,difficulty:"advanced",equipment:"bodyweight",xp:110,exercises:[{name:"Sprint in Place",sets:5,reps:"20s",rest:20,tip:"100% effort",anim:"hk"},{name:"Burpees",sets:4,reps:10,rest:20,tip:"No rest at top",anim:"burpee"},{name:"Jump Lunges",sets:4,reps:16,rest:20,tip:"Alternate mid-air",anim:"lunge"},{name:"Power Push-Ups",sets:3,reps:12,rest:20,tip:"Push off floor",anim:"pu"}]},
  { id:31,name:"Plyometric Power",type:"hiit",duration:20,difficulty:"advanced",equipment:"bodyweight",xp:120,exercises:[{name:"Box Jumps",sets:4,reps:10,rest:20,tip:"Step up, jump down",anim:"squat"},{name:"Lateral Bounds",sets:4,reps:16,rest:15,tip:"Stick the landing",anim:"hk"},{name:"Depth Jumps",sets:3,reps:8,rest:25,tip:"Step off, explode up",anim:"squat"},{name:"Plyo Push-Ups",sets:3,reps:8,rest:25,tip:"Hands leave floor",anim:"pu"},{name:"Single-Leg Hops",sets:3,reps:10,rest:20,tip:"Each leg",anim:"hk"}]},
  { id:32,name:"Core Annihilator",type:"strength",duration:15,difficulty:"advanced",equipment:"bodyweight",xp:100,exercises:[{name:"Ab Wheel Rollouts",sets:3,reps:10,rest:25,tip:"Full extension",anim:"plank"},{name:"Hanging Leg Raises",sets:3,reps:12,rest:25,tip:"Toes to bar",anim:"crunch"},{name:"Dragon Flags",sets:3,reps:6,rest:30,tip:"Straight body",anim:"crunch"},{name:"Human Flag Prep",sets:3,reps:"10s",rest:30,tip:"Side plank on pole",anim:"plank"},{name:"V-Sit Hold",sets:3,reps:"20s",rest:25,tip:"Legs and torso at 45°",anim:"crunch"}]},
  { id:33,name:"Endurance Circuit",type:"hiit",duration:30,difficulty:"advanced",equipment:"bodyweight",xp:150,exercises:[{name:"Burpees",sets:5,reps:12,rest:15,tip:"Non-stop pace",anim:"burpee"},{name:"Mountain Climbers",sets:5,reps:40,rest:15,tip:"Drive knees fast",anim:"mc"},{name:"Jump Squats",sets:5,reps:20,rest:15,tip:"Quarter squat jump",anim:"squat"},{name:"Push-Up Variations",sets:5,reps:10,rest:15,tip:"Change width each set",anim:"pu"},{name:"High Knees Sprint",sets:5,reps:40,rest:15,tip:"Arms pumping",anim:"hk"},{name:"Plank Jacks",sets:4,reps:20,rest:15,tip:"Jump feet wide",anim:"plank"}]},
  { id:34,name:"Flexibility Master",type:"flexibility",duration:25,difficulty:"advanced",equipment:"bodyweight",xp:90,exercises:[{name:"Deep Squat Hold",sets:3,reps:"60s",rest:15,tip:"Heels flat",anim:"squat"},{name:"Pigeon Pose",sets:2,reps:"60s",rest:10,tip:"Each side",anim:"yoga"},{name:"Pancake Stretch",sets:3,reps:"45s",rest:10,tip:"Legs wide, chest forward",anim:"yoga"},{name:"Bridge Hold",sets:3,reps:"30s",rest:15,tip:"Push hips high",anim:"bridge"},{name:"King Pigeon",sets:2,reps:"30s",rest:15,tip:"Grab back foot",anim:"yoga"},{name:"Splits Progression",sets:2,reps:"45s",rest:15,tip:"Use blocks for support",anim:"yoga"}]},
  { id:35,name:"AMRAP Challenge",type:"hiit",duration:20,difficulty:"advanced",equipment:"bodyweight",xp:125,exercises:[{name:"Burpees",sets:1,reps:10,rest:0,tip:"No rest between moves",anim:"burpee"},{name:"Push-Ups",sets:1,reps:15,rest:0,tip:"Go go go",anim:"pu"},{name:"Air Squats",sets:1,reps:20,rest:0,tip:"Full depth",anim:"squat"},{name:"Sit-Ups",sets:1,reps:15,rest:0,tip:"Touch toes",anim:"crunch"},{name:"Repeat 4 rounds",sets:4,reps:1,rest:60,tip:"Rest 1 min between rounds",anim:"jj"}]},
  { id:36,name:"Advanced Yoga",type:"flexibility",duration:20,difficulty:"advanced",equipment:"bodyweight",xp:85,exercises:[{name:"Sun Salutation B",sets:5,reps:3,rest:5,tip:"Flow with breath",anim:"yoga"},{name:"Crow to Tripod",sets:3,reps:5,rest:15,tip:"Shift weight forward",anim:"yoga"},{name:"Wheel Pose",sets:3,reps:"20s",rest:15,tip:"Push through shoulders",anim:"bridge"},{name:"Firefly Pose",sets:3,reps:"10s",rest:15,tip:"Lift hips high",anim:"yoga"},{name:"Handstand Practice",sets:3,reps:"15s",rest:20,tip:"Kick up against wall",anim:"plank"}]},
];

const CHALLENGES_DB = [
  {id:1,name:"100 Push-Up Challenge",desc:"100 push-ups daily",days:30,icon:"\u{1F4AA}",participants:2847,xpReward:500},
  {id:2,name:"Plank Warrior",desc:"5 min plank daily",days:14,icon:"\u{1F9D8}",participants:1523,xpReward:300},
  {id:3,name:"10K Steps Daily",desc:"Walk 10,000 steps",days:21,icon:"\u{1F6B6}",participants:4102,xpReward:400},
  {id:4,name:"Morning Stretch",desc:"10-min stretch AM",days:7,icon:"\u{1F305}",participants:987,xpReward:150},
  {id:5,name:"HIIT Monster",desc:"20 min HIIT 5x/week",days:30,icon:"\u{1F525}",participants:1876,xpReward:600},
];

const BADGES_DB = [
  {id:"first_flame",name:"First Flame",icon:"\u{1F525}",desc:"First workout"},
  {id:"streak_7",name:"Streak Starter",icon:"\u26A1",desc:"7-day streak"},
  {id:"streak_30",name:"Iron Will",icon:"\u{1F6E1}\uFE0F",desc:"30-day streak"},
  {id:"xp_1000",name:"XP Hunter",icon:"\u{1F48E}",desc:"1,000 XP"},
  {id:"xp_5000",name:"XP Legend",icon:"\u{1F451}",desc:"5,000 XP"},
  {id:"age_test",name:"Age Defier",icon:"\u{1F9EC}",desc:"Fitness Age Test"},
  {id:"challenge_1",name:"Challenger",icon:"\u{1F3C6}",desc:"Join a challenge"},
  {id:"workouts_10",name:"Dedicated",icon:"\u{1F4AA}",desc:"10 workouts"},
  {id:"food_tracker",name:"Nutrition Nerd",icon:"\u{1F957}",desc:"Log 10 foods"},
  {id:"early_bird",name:"Early Adopter",icon:"\u{1F423}",desc:"First users"},
];

const MOTIV = {
  cricket:[
    "\u{1F3CF} \"I am not talented, I am obsessed.\" — Virat Kohli",
    "\u{1F3CF} \"The process is more important than the result.\" — MS Dhoni",
    "\u{1F3CF} \"People throw stones at you and you convert them into milestones.\" — Sachin Tendulkar",
    "\u{1F3CF} \"I have always believed that process is more important than results.\" — Rahul Dravid",
    "\u{1F3CF} \"Self-belief and hard work will always earn you success.\" — Virat Kohli",
    "\u{1F3CF} \"You don't play for revenge, you play for respect.\" — MS Dhoni",
    "\u{1F3CF} \"It's important to learn and not repeat the same mistakes.\" — Sachin Tendulkar",
    "\u{1F3CF} \"I just keep it simple. Watch the ball and play the ball.\" — Sachin Tendulkar",
    "\u{1F3CF} \"Fitness is not about being better than someone else. It's about being better than you used to be.\" — Virat Kohli",
    "\u{1F3CF} \"When people start throwing stones at you, you turn them into milestones.\" — Sachin Tendulkar",
    "\u{1F3CF} \"The best way to take wickets is to bowl well.\" — Glenn McGrath",
    "\u{1F3CF} \"Cricket is a team game. If you want fame for yourself, go play an individual sport.\" — Sourav Ganguly",
    "\u{1F3CF} \"If you keep your fitness, you don't need to worry about age.\" — Wasim Akram",
    "\u{1F3CF} \"Age is just a number. It's your fitness and attitude that define you.\" — Sachin Tendulkar",
    "\u{1F3CF} \"Hard work beats talent when talent doesn't work hard.\" — Rahul Dravid",
    "\u{1F3CF} \"I believe in giving my best every single day in practice.\" — Rohit Sharma",
    "\u{1F3CF} \"I want to be the fittest cricketer India has ever produced.\" — Virat Kohli",
    "\u{1F3CF} \"Enjoy the game and chase your dreams.\" — Sachin Tendulkar",
    "\u{1F3CF} \"When you aim for perfection, you discover it's a moving target.\" — Ben Stokes",
    "\u{1F3CF} \"Discipline is the bridge between goals and accomplishment.\" — Ricky Ponting",
    "\u{1F3CF} \"Stay hungry, stay foolish, stay fit.\" — Jasprit Bumrah on his training philosophy",
    "\u{1F3CF} \"Cricket taught me the value of patience and persistence.\" — Anil Kumble",
    "\u{1F3CF} \"Consistency comes from discipline, not motivation.\" — Steve Waugh",
    "\u{1F3CF} \"If you don't have confidence, you'll always find a way not to win.\" — Carl Hooper",
    "\u{1F3CF} \"Your body is your most important piece of equipment in cricket.\" — AB de Villiers",
  ],
  football:[
    "\u26BD \"I'm not the best because of talent. I'm the best because of my mentality.\" — Cristiano Ronaldo",
    "\u26BD \"You have to fight to reach your dream. You have to sacrifice and work hard for it.\" — Lionel Messi",
    "\u26BD \"I don't have time for hobbies. At the end of the day, I treat my job as a hobby. It's something I love doing.\" — David Beckham",
    "\u26BD \"I always want more. Whether it's a goal, an assist, I'm not satisfied.\" — Cristiano Ronaldo",
    "\u26BD \"I start early, and I stay late, day after day, year after year.\" — Cristiano Ronaldo",
    "\u26BD \"Impossible is nothing.\" — Pelé",
    "\u26BD \"Success is no accident. It is hard work, perseverance, learning, studying, sacrifice.\" — Pelé",
    "\u26BD \"The secret is to believe in your dreams; in your potential that you can be like your star.\" — Neymar",
    "\u26BD \"Football is not just about scoring goals. It's about winning together.\" — Sunil Chhetri",
    "\u26BD \"When you want to succeed as bad as you want to breathe, then you'll be successful.\" — Zlatan Ibrahimovi\u0107",
    "\u26BD \"I am living my dream. Never stop dreaming.\" — Kylian Mbappé",
    "\u26BD \"The more difficult the victory, the greater the happiness in winning.\" — Pelé",
    "\u26BD \"Every season is a new opportunity.\" — Mohamed Salah",
    "\u26BD \"A penalty is a cowardly way to score. — Pelé",
    "\u26BD \"I've failed over and over again in my life and that is why I succeed.\" — Thierry Henry",
    "\u26BD \"Talent without working hard is nothing.\" — Cristiano Ronaldo",
    "\u26BD \"Your love makes me strong. Your hate makes me unstoppable.\" — Cristiano Ronaldo",
    "\u26BD \"You can overcome anything, if and only if you love something enough.\" — Lionel Messi",
    "\u26BD \"Football is a collective sport. One person alone cannot win.\" — Zinedine Zidane",
    "\u26BD \"The ball is round, the game lasts 90 minutes, and everything else is just theory.\" — Sepp Herberger",
    "\u26BD \"Dream big and never give up.\" — Sunil Chhetri to young Indian athletes",
    "\u26BD \"It took me 17 years and 114 days to become an overnight success.\" — Lionel Messi",
    "\u26BD \"I am proof that hard work can take you anywhere in the world.\" — Mohamed Salah",
    "\u26BD \"I don't need the best hairstyle or the best body. Just give me a ball at my feet.\" — Lionel Messi",
    "\u26BD \"If you want to be the best, you have to do things other people aren't willing to do.\" — Erling Haaland",
  ],
  tennis:[
    "\u{1F3BE} \"I play each point like my life depends on it.\" — Rafael Nadal",
    "\u{1F3BE} \"If you don't practice you don't deserve to win.\" — Andre Agassi",
    "\u{1F3BE} \"There is no way around the hard work. Embrace it.\" — Roger Federer",
    "\u{1F3BE} \"I fear no one, but I respect everyone.\" — Rafael Nadal",
    "\u{1F3BE} \"I try to be the best version of myself, not the best version of anyone else.\" — Novak Djokovic",
    "\u{1F3BE} \"You always want to quit when it's hard. Don't.\" — Serena Williams",
    "\u{1F3BE} \"A champion is defined not by their wins but by how they recover when they fall.\" — Serena Williams",
    "\u{1F3BE} \"The only way to do it is to do it.\" — Billie Jean King",
    "\u{1F3BE} \"You have to believe in yourself when no one else does.\" — Serena Williams",
    "\u{1F3BE} \"I've always considered myself the best and the top.\" — Novak Djokovic",
    "\u{1F3BE} \"Just believe in yourself. Even if you don't, pretend that you do and at some point, you will.\" — Venus Williams",
    "\u{1F3BE} \"What makes something special is not just what you have to gain, but what you feel there is to lose.\" — Andre Agassi",
    "\u{1F3BE} \"I didn't have talent. I had tenacity.\" — Rafael Nadal",
    "\u{1F3BE} \"As long as I keep working hard, the results will come.\" — Rafael Nadal",
    "\u{1F3BE} \"Every match is a new beginning.\" — Roger Federer",
    "\u{1F3BE} \"Concentration is the ability to think about absolutely nothing when it is absolutely necessary.\" — Roger Federer",
    "\u{1F3BE} \"You just can't beat the person who never gives up.\" — Babe Ruth (shared by Djokovic)",
    "\u{1F3BE} \"I've grown most not from victories, but from setbacks.\" — Roger Federer (Dartmouth speech 2024)",
    "\u{1F3BE} \"Tennis is a mental game. Everyone is fit, everyone hits great shots.\" — Novak Djokovic",
    "\u{1F3BE} \"The difference between a good player and a great one is mental strength.\" — Steffi Graf",
    "\u{1F3BE} \"Nutrition and rest are as important as training itself.\" — Novak Djokovic",
    "\u{1F3BE} \"Pressure is a privilege.\" — Billie Jean King",
    "\u{1F3BE} \"The body achieves what the mind believes.\" — Sania Mirza",
    "\u{1F3BE} \"I was born to play tennis.\" — Maria Sharapova",
    "\u{1F3BE} \"My ambition is to do what I enjoy, and I enjoy winning.\" — Roger Federer",
  ],
  athletics:[
    "\u{1F3C3} \"I don't think limits.\" — Usain Bolt",
    "\u{1F3C3} \"Dreams are free. Goals have a cost.\" — Usain Bolt",
    "\u{1F3C3} \"I trained 4 years to run 9 seconds and people give up when they don't see results in 2 months.\" — Usain Bolt",
    "\u{1F3C3} \"The real purpose of running isn't to win a race. It's to test the limits of the human heart.\" — Bill Bowerman",
    "\u{1F3C3} \"Run when you can, walk if you have to, crawl if you must; just never give up.\" — Dean Karnazes",
    "\u{1F3C3} \"The miracle isn't that I finished. The miracle is that I had the courage to start.\" — John Bingham",
    "\u{1F3C3} \"For me, losing a pet was harder than losing a gold medal.\" — P.T. Usha on priorities",
    "\u{1F3C3} \"Gold medals aren't really made of gold. They're made of sweat, determination, and hard-to-find alloy called guts.\" — Dan Gable",
    "\u{1F3C3} \"Pain is temporary. Quitting lasts forever.\" — Lance Armstrong (on running mindset)",
    "\u{1F3C3} \"There is no shortcut to success. Just hard work and determination.\" — Neeraj Chopra",
    "\u{1F3C3} \"If you want to become the best runner you can be, start now.\" — Carl Lewis",
    "\u{1F3C3} \"Never underestimate the power of dreams and the influence of the human spirit.\" — Wilma Rudolph",
    "\u{1F3C3} \"The body does not want you to do this. As you run, it tells you to stop but the mind clings on.\" — Eliud Kipchoge",
    "\u{1F3C3} \"No human is limited.\" — Eliud Kipchoge",
    "\u{1F3C3} \"Only the disciplined ones are free in life.\" — Eliud Kipchoge",
    "\u{1F3C3} \"Make sure your worst enemy doesn't live between your own two ears.\" — Laird Hamilton",
    "\u{1F3C3} \"I always loved running. It was something you could do by yourself and under your own power.\" — Jesse Owens",
    "\u{1F3C3} \"Running is about finding your inner peace, and so is a life well lived.\" — Dean Karnazes",
    "\u{1F3C3} \"Hard work has made it easy. That is my secret.\" — Nadia Comaneci",
    "\u{1F3C3} \"My main aim is to enjoy my game and keep performing consistently.\" — Neeraj Chopra",
    "\u{1F3C3} \"Champions keep playing until they get it right.\" — Billie Jean King",
    "\u{1F3C3} \"You can't put a limit on anything.\" — Michael Johnson",
    "\u{1F3C3} \"I hated every minute of training, but I said don't quit.\" — Muhammad Ali (on fitness discipline)",
    "\u{1F3C3} \"Set your goals high, and don't stop till you get there.\" — Bo Jackson",
    "\u{1F3C3} \"The will to win means nothing without the will to prepare.\" — Juma Ikangaa",
  ],
  default:[
    "\u{1F525} Your only competition is yesterday's you. Every rep counts.",
    "\u{1F4AA} Sweat now, flex later. Consistency beats intensity.",
    "\u26A1 1% better every single day. That's 37x better in a year.",
    "\u{1F3C6} Champions train on the days they don't feel like it.",
    "\u{1F48E} Pain today = strength tomorrow. Push through.",
    "\u2705 Don't stop when tired. Stop when done.",
    "\u{1F680} Small steps still move you forward. Keep going.",
    "\u{1F4AA} The only bad workout is the one that didn't happen.",
    "\u{1F525} Discipline is choosing between what you want now and what you want most.",
    "\u26A1 It's not about having time. It's about making time.",
    "\u{1F94A} \"I hate every minute of training, but I said, 'Don't quit. Suffer now and live the rest of your life as a champion.'\" \u2014 Muhammad Ali",
    "\u{1F94A} \"I don't count my sit-ups; I only start counting when it starts hurting because that's when it really counts.\" \u2014 Muhammad Ali",
    "\u{1F94A} \"To be a great champion, you must believe you are the best. If you're not, pretend you are.\" \u2014 Muhammad Ali",
    "\u{1F4AA} \"Strength does not come from winning. Your struggles develop your strengths.\" \u2014 Arnold Schwarzenegger",
    "\u{1F4AA} \"The mind is the limit. As long as the mind can envision that you can do something, you can do it.\" \u2014 Arnold Schwarzenegger",
    "\u{1F525} \"Hard work beats talent when talent doesn't work hard.\" \u2014 Tim Notke",
    "\u{1F525} \"The more I sweat in training, the less I bleed in battle.\" \u2014 Richard Marcinko",
    "\u{1F525} \"Continuous effort \u2014 not strength or intelligence \u2014 is the key to unlocking our potential.\" \u2014 Liane Cardes",
    "\u{1F525} \"Winning is not a sometime thing; it's an all the time thing.\" \u2014 Vince Lombardi",
    "\u{1F525} \"Persistence can change failure into extraordinary achievement.\" \u2014 Matt Biondi",
    "\u{1F525} \"Today I will do what others won't, so tomorrow I can accomplish what others can't.\" \u2014 Jerry Rice",
    "\u{1F525} \"Motivation is what gets you started. Habit is what keeps you going.\" \u2014 Jim Ryun",
    "\u{1F525} \"The vision of a champion is someone bent over, drenched in sweat, at exhaustion, when no one else is watching.\" \u2014 Anson Dorrance",
    "\u{1F525} \"There may be people that have more talent than you, but there's no excuse for anyone to work harder than you do.\" \u2014 Derek Jeter",
    "\u{1F525} \"Age is no barrier. It's a limitation you put on your mind.\" \u2014 Jackie Joyner-Kersee",
  ]
};

// Extended sport-specific quotes (added in v1.0.1)
MOTIV.cricket.push(
  "\u{1F3CF} \"Dedication is not what others expect from you, it is what you can give to or expect from yourself.\" \u2014 Virat Kohli",
  "\u{1F3CF} \"There is no substitute for hard work.\" \u2014 Sachin Tendulkar",
  "\u{1F3CF} \"Focus on the process, and the results will take care of themselves.\" \u2014 MS Dhoni",
  "\u{1F3CF} \"I just want to be the best version of myself.\" \u2014 Virat Kohli",
  "\u{1F3CF} \"Fitness is a state of mind.\" \u2014 Virat Kohli"
);

MOTIV.football.push(
  "\u26BD \"Your love makes me strong, your hate makes me unstoppable.\" \u2014 Cristiano Ronaldo",
  "\u26BD \"Training is the most important part of my day. It's when I push my limits.\" \u2014 Cristiano Ronaldo",
  "\u26BD \"Success is not an accident. It is hard work, perseverance, learning, studying, and sacrifice.\" \u2014 Pel\u00E9",
  "\u26BD \"I always want more. Whether it's a goal, or winning a game, I am never satisfied.\" \u2014 Lionel Messi"
);

MOTIV.tennis.push(
  "\u{1F3BE} \"My strength is my mental toughness. I just don't give up.\" \u2014 Rafael Nadal",
  "\u{1F3BE} \"You have to believe in yourself when no one else does \u2014 that makes you a winner right there.\" \u2014 Venus Williams",
  "\u{1F3BE} \"I feel like my best is yet to come.\" \u2014 Serena Williams",
  "\u{1F3BE} \"To be the best, you must learn how to handle the worst.\" \u2014 Novak Djokovic",
  "\u{1F3BE} \"You have to believe in the process even when the results aren't showing yet.\" \u2014 Roger Federer",
  "\u{1F3BE} \"Champions keep playing until they get it right.\" \u2014 Billie Jean King"
);

MOTIV.athletics.push(
  "\u{1F3C3} \"I don't think I'm better than anyone else, but I do think I'm different.\" \u2014 Usain Bolt",
  "\u{1F3C3} \"I've reached a point where I feel I can achieve anything if I put my mind to it.\" \u2014 Usain Bolt",
  "\u{1F3C3} \"You can't put a limit on anything. The more you dream, the farther you get.\" \u2014 Michael Phelps",
  "\u{1F3C3} \"If you want to be the best, you have to do things that other people aren't willing to do.\" \u2014 Michael Phelps",
  "\u{1F3C3} \"No matter how good you are, you can always get better.\" \u2014 Tiger Woods",
  "\u{1F3C3} \"I've failed over and over and over again in my life. And that is why I succeed.\" \u2014 Michael Jordan",
  "\u{1F3C3} \"You miss 100% of the shots you don't take.\" \u2014 Wayne Gretzky",
  "\u{1F3C3} \"Obstacles don't have to stop you. If you run into a wall, don't turn around and give up.\" \u2014 Michael Jordan",
  "\u{1F3C3} \"You have to expect things of yourself before you can do them.\" \u2014 Michael Jordan",
  "\u{1F3C3} \"I've always believed that if you put in the work, the results will come.\" \u2014 Michael Jordan",
  "\u{1F3C3} \"Don't be afraid of failure. This is the way to succeed.\" \u2014 LeBron James",
  "\u{1F3C3} \"The most important thing is to try and inspire people so that they can be great in whatever they want to do.\" \u2014 Kobe Bryant",
  "\u{1F3C3} \"It's not the size of the dog in the fight, it's the size of the fight in the dog.\" \u2014 Archie Griffin"
);

const REELS = [
  {id:1,title:"5-Min Ab Burner",trainer:"FitStreak",gradient:"linear-gradient(135deg,#FF6B35,#E94560)",exercises:["Crunches x20","Plank 30s","Leg Raises x15","Twists x20"],duration:"5:00",workoutId:8},
  {id:2,title:"No-Equipment HIIT",trainer:"FitStreak",gradient:"linear-gradient(135deg,#667eea,#764ba2)",exercises:["Burpees x10","Jump Squats x15","High Knees 30s","Climbers x20"],duration:"15:00",workoutId:1},
  {id:3,title:"Morning Yoga Flow",trainer:"FitStreak",gradient:"linear-gradient(135deg,#11998e,#38ef7d)",exercises:["Sun Salutation x5","Warrior II 30s","Tree Pose 20s","Savasana 60s"],duration:"10:00",workoutId:14},
  {id:4,title:"Upper Body No Equipment",trainer:"FitStreak",gradient:"linear-gradient(135deg,#fc5c7d,#6a82fb)",exercises:["Push-Ups x15","Diamond x10","Dips x12","Shoulder Taps x20"],duration:"8:00",workoutId:16},
  {id:5,title:"Leg Day at Home",trainer:"FitStreak",gradient:"linear-gradient(135deg,#f093fb,#f5576c)",exercises:["Squats x20","Lunges x16","Bridges x15","Wall Sit 45s"],duration:"10:00",workoutId:12},
  {id:6,title:"Full Body Fat Burn",trainer:"FitStreak",gradient:"linear-gradient(135deg,#FA8BFF,#2BD2FF 50%,#2BFF88)",exercises:["Jumping Jacks x30","Squats x20","Push-Ups x15","Burpees x10"],duration:"20:00",workoutId:13},
  {id:7,title:"Glute Builder Blast",trainer:"FitStreak",gradient:"linear-gradient(135deg,#fa709a,#fee140)",exercises:["Sumo Squats x15","Lunges x12","Bridges x15","Donkey Kicks x15"],duration:"18:00",workoutId:9},
  {id:8,title:"Tabata Torch",trainer:"FitStreak",gradient:"linear-gradient(135deg,#a8edea,#fed6e3)",exercises:["Burpees 20s","Squat Jumps 20s","Push-Ups 20s","Climbers 20s"],duration:"8:00",workoutId:10},
  {id:9,title:"Beginner's First Workout",trainer:"FitStreak",gradient:"linear-gradient(135deg,#84fab0,#8fd3f4)",exercises:["Squats x10","Knee Push-Ups x8","Bridges x12","Plank 20s"],duration:"12:00",workoutId:11},
  {id:10,title:"Six-Pack Challenge",trainer:"FitStreak",gradient:"linear-gradient(135deg,#f5576c,#f093fb)",exercises:["Sit-Ups x20","Reverse Crunches x15","Side Plank","V-Ups x12"],duration:"15:00",workoutId:8},
  {id:11,title:"Lower Body Burn",trainer:"FitStreak",gradient:"linear-gradient(135deg,#43e97b,#38f9d7)",exercises:["Squats x20","Forward Lunges x12","Bulgarian Split","Wall Sit 45s"],duration:"20:00",workoutId:12},
  {id:12,title:"Total Body HIIT",trainer:"FitStreak",gradient:"linear-gradient(135deg,#fa8bff,#2bd2ff)",exercises:["Jumping Jacks x30","Burpees x12","Push-Ups x15","Squat Jumps x15"],duration:"25:00",workoutId:13},
  {id:13,title:"Power Yoga Flow",trainer:"FitStreak",gradient:"linear-gradient(135deg,#48c6ef,#6f86d6)",exercises:["Sun Salutation x5","Warrior I","Triangle","Crow Pose"],duration:"20:00",workoutId:14},
  {id:14,title:"Quick 5-Min Sweat",trainer:"FitStreak",gradient:"linear-gradient(135deg,#fdfcfb,#e2d1c3)",exercises:["Jacks x30","High Knees x30","Squats x15","Push-Ups x10"],duration:"5:00",workoutId:15},
  {id:15,title:"Arm Sculptor",trainer:"FitStreak",gradient:"linear-gradient(135deg,#ff9a9e,#fad0c4)",exercises:["Push-Ups x12","Diamond x8","Pike x10","Tricep Dips x12"],duration:"15:00",workoutId:16},
  {id:16,title:"Bedtime Stretch",trainer:"FitStreak",gradient:"linear-gradient(135deg,#a18cd1,#fbc2eb)",exercises:["Neck Rolls x5","Spinal Twist","Hamstring","Child's Pose"],duration:"8:00",workoutId:17},
  {id:17,title:"Plank Power Hour",trainer:"FitStreak",gradient:"linear-gradient(135deg,#ffecd2,#fcb69f)",exercises:["Plank 45s","Side Plank","Shoulder Taps x20","Forearm Plank"],duration:"10:00",workoutId:18},
  {id:18,title:"Morning Energizer",trainer:"FitStreak",gradient:"linear-gradient(135deg,#a1c4fd,#c2e9fb)",exercises:["Arm Circles","Toe Touches","Marching","Jumping Jacks"],duration:"7:00",workoutId:7},
];

function ExAnim({type,size=200,showLabel=false,color="auto"}){
  const[f,setF]=useState(0);
  const uid=useRef(Math.random().toString(36).slice(2,7)).current;
  useEffect(()=>{const iv=setInterval(()=>setF(x=>(x+1)%120),33);return()=>clearInterval(iv)},[]);
  const p=f/120,b=Math.sin(p*Math.PI*2),ab=Math.abs(b),s=size,cx=s/2,cy=s/2;
  const colors={jj:"#FF6B35",burpee:"#E94560",squat:"#667eea",mc:"#38ef7d",pu:"#fc5c7d",plank:"#f093fb",yoga:"#11998e",hk:"#FF6B35",crunch:"#E94560",lunge:"#667eea",bridge:"#38ef7d"};
  const c=color==="auto"?(colors[type]||"#FF6B35"):color;
  const c2=c+"40";
  // Body dimensions
  const hr=s*.065,bw=s*.035;
  const headY=cy-s*.2,shoulderY=headY+hr+s*.04,hipY=cy+s*.06,kneeOff=s*.16,footOff=s*.28;
  
  function limb(x1,y1,x2,y2,w=bw){return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={w} strokeLinecap="round"/>}
  function joint(x,y,r=bw*.6){return <circle cx={x} cy={y} r={r} fill={c}/>}
  
  const figs={
    jj:()=>{const as=ab*s*.24,ls=ab*s*.17,jh=ab*s*.07;const hy=headY-jh;
      return <g><circle cx={cx} cy={hy} r={hr} fill={c}/>{joint(cx,hy+hr+2)}{limb(cx,hy+hr+2,cx,hipY-jh)}{limb(cx,shoulderY-jh,cx-as,shoulderY-as*.7-jh)}{limb(cx,shoulderY-jh,cx+as,shoulderY-as*.7-jh)}{limb(cx,hipY-jh,cx-ls,hipY+footOff-jh)}{limb(cx,hipY-jh,cx+ls,hipY+footOff-jh)}{joint(cx-as,shoulderY-as*.7-jh,3)}{joint(cx+as,shoulderY-as*.7-jh,3)}{joint(cx-ls,hipY+footOff-jh,3)}{joint(cx+ls,hipY+footOff-jh,3)}</g>},
    burpee:()=>{const ph=p<.3?0:p<.55?1:p<.8?2:3;
      if(ph===0){const t=p/.3,sq=t*s*.12;return <g><circle cx={cx} cy={headY+sq} r={hr} fill={c}/>{limb(cx,headY+sq+hr,cx,hipY+sq*.5)}{limb(cx,shoulderY+sq,cx-16,shoulderY+sq+12)}{limb(cx,shoulderY+sq,cx+16,shoulderY+sq+12)}{limb(cx,hipY+sq*.5,cx-14,hipY+footOff)}{limb(cx,hipY+sq*.5,cx+14,hipY+footOff)}</g>}
      if(ph===1){const pp=(p-.3)/.25;const pushD=Math.sin(pp*Math.PI)*s*.04;return <g><circle cx={cx-s*.17} cy={cy-2+pushD} r={hr} fill={c}/>{limb(cx-s*.14,cy+pushD,cx+s*.16,cy+2+pushD)}{limb(cx-s*.07,cy-2+pushD,cx-s*.13,cy+s*.1+pushD)}{limb(cx+s*.07,cy+pushD,cx+s*.13,cy+s*.1+pushD)}{limb(cx+s*.16,cy+2+pushD,cx+s*.24,cy+pushD+s*.1)}</g>}
      if(ph===2){const t=(p-.55)/.25,sq=(1-t)*s*.1;return <g><circle cx={cx} cy={headY+sq} r={hr} fill={c}/>{limb(cx,headY+sq+hr,cx,hipY+sq*.4)}{limb(cx,shoulderY+sq,cx-14,shoulderY+sq+10)}{limb(cx,shoulderY+sq,cx+14,shoulderY+sq+10)}{limb(cx,hipY+sq*.4,cx-14,hipY+footOff)}{limb(cx,hipY+sq*.4,cx+14,hipY+footOff)}</g>}
      const jh=Math.sin((p-.8)/.2*Math.PI)*s*.14;return <g><circle cx={cx} cy={headY-jh} r={hr} fill={c}/>{limb(cx,headY-jh+hr,cx,hipY-jh)}{limb(cx,shoulderY-jh,cx-20,shoulderY-18-jh)}{limb(cx,shoulderY-jh,cx+20,shoulderY-18-jh)}{limb(cx,hipY-jh,cx-10,hipY+footOff-jh)}{limb(cx,hipY-jh,cx+10,hipY+footOff-jh)}</g>},
    squat:()=>{const d=ab*s*.12;return <g><circle cx={cx} cy={headY+d} r={hr} fill={c}/>{limb(cx,headY+d+hr,cx,hipY+d*.6)}{limb(cx,shoulderY+d,cx-20,shoulderY+d+8)}{limb(cx,shoulderY+d,cx+20,shoulderY+d+8)}{limb(cx,hipY+d*.6,cx-16,hipY+footOff)}{limb(cx,hipY+d*.6,cx+16,hipY+footOff)}{joint(cx,hipY+d*.6,4)}{joint(cx-16,hipY+footOff,3)}{joint(cx+16,hipY+footOff,3)}</g>},
    mc:()=>{const sw=b>0,kd=ab*s*.16;return <g><circle cx={cx-s*.17} cy={cy-8} r={hr} fill={c}/>{limb(cx-s*.13,cy-4,cx+s*.14,cy+4)}{limb(cx-s*.07,cy-2,cx-s*.18,cy+s*.08)}{limb(cx+s*.14,cy+4,cx+(sw?-2:s*.14),cy+4+(sw?s*.18:kd))}{limb(cx+s*.14,cy+4,cx+(!sw?-2:s*.14),cy+4+(!sw?s*.18:kd))}{joint(cx+(sw?-2:s*.14),cy+4+(sw?s*.18:kd),3)}{joint(cx+(!sw?-2:s*.14),cy+4+(!sw?s*.18:kd),3)}</g>},
    pu:()=>{const d=ab*s*.06;return <g><circle cx={cx-s*.19} cy={cy-5+d} r={hr} fill={c}/>{limb(cx-s*.15,cy+d-1,cx+s*.16,cy+d+2)}{limb(cx-s*.08,cy+d-3,cx-s*.15,cy+s*.11+d)}{limb(cx+s*.09,cy+d,cx+s*.15,cy+s*.11+d)}{limb(cx+s*.16,cy+d+2,cx+s*.24,cy+d+s*.1)}{joint(cx-s*.15,cy+s*.11+d,3)}{joint(cx+s*.15,cy+s*.11+d,3)}</g>},
    plank:()=>{const sh=Math.sin(f*.3)*1.5;return <g transform={`translate(0,${sh})`}><circle cx={cx-s*.19} cy={cy-3} r={hr} fill={c}/>{limb(cx-s*.15,cy,cx+s*.2,cy+2)}{limb(cx-s*.09,cy-2,cx-s*.13,cy+s*.09)}{limb(cx+s*.2,cy+2,cx+s*.2,cy+s*.09)}{joint(cx-s*.13,cy+s*.09,3)}{joint(cx+s*.2,cy+s*.09,3)}</g>},
    yoga:()=>{const sw=Math.sin(p*Math.PI*2)*6;return <g><circle cx={cx+sw*.3} cy={headY-6} r={hr} fill={c}/>{limb(cx+sw*.2,headY+hr-4,cx,hipY)}{limb(cx+sw*.2,shoulderY-2,cx-24+sw,shoulderY-14)}{limb(cx+sw*.2,shoulderY-2,cx+24+sw,shoulderY-14)}{limb(cx,hipY,cx-18,hipY+footOff)}{limb(cx,hipY,cx+18,hipY+footOff)}{joint(cx-24+sw,shoulderY-14,3)}{joint(cx+24+sw,shoulderY-14,3)}</g>},
    hk:()=>{const lu=b>0,kh=ab*s*.14;return <g><circle cx={cx} cy={headY-kh*.2} r={hr} fill={c}/>{limb(cx,headY-kh*.2+hr,cx,hipY)}{limb(cx,hipY,lu?cx-5:cx-12,lu?hipY-kh+10:hipY+footOff)}{limb(cx,hipY,!lu?cx+5:cx+12,!lu?hipY-kh+10:hipY+footOff)}{limb(cx,shoulderY,cx-18,shoulderY+(lu?-10:10))}{limb(cx,shoulderY,cx+18,shoulderY+(!lu?-10:10))}</g>},
    crunch:()=>{const a=ab*22;return <g><circle cx={cx-12} cy={cy-a*.3} r={hr} fill={c}/>{limb(cx-8,cy-a*.2+6,cx+6,cy+16)}{limb(cx-8,cy-a*.2+10,cx-24,cy-a*.15)}{limb(cx-8,cy-a*.2+10,cx+8,cy-a*.15)}{limb(cx+6,cy+16,cx+22,cy+s*.11)}{limb(cx+6,cy+16,cx-12,cy+s*.11)}</g>},
    lunge:()=>{const d=ab*s*.1;return <g><circle cx={cx} cy={headY+d*.5} r={hr} fill={c}/>{limb(cx,headY+d*.5+hr,cx,hipY+d*.3)}{limb(cx,shoulderY+d*.3,cx-16,shoulderY+d*.3+6)}{limb(cx,shoulderY+d*.3,cx+16,shoulderY+d*.3+6)}{limb(cx,hipY+d*.3,cx-20,hipY+footOff)}{limb(cx,hipY+d*.3,cx+14,hipY+footOff)}{joint(cx-20,hipY+footOff,3)}{joint(cx+14,hipY+footOff,3)}</g>},
    bridge:()=>{const lift=ab*s*.08;return <g><circle cx={cx-s*.15} cy={cy+s*.06-lift*.3} r={hr} fill={c}/>{limb(cx-s*.1,cy+s*.06-lift*.2,cx+s*.05,cy+s*.04-lift)}{limb(cx+s*.05,cy+s*.04-lift,cx+s*.18,cy+s*.12)}{limb(cx+s*.05,cy+s*.04-lift,cx-s*.08,cy+s*.12)}{joint(cx+s*.18,cy+s*.12,3)}{joint(cx-s*.08,cy+s*.12,3)}</g>},
  };
  const render=figs[type]||figs.jj;
  const phase=Math.floor(p*4)%4;
  const phaseDot=(i)=>({cx:cx-12+i*8,cy:hipY+footOff+16,r:i===phase?3:2,fill:i===phase?c:"#ffffff30"});
  
  return <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} style={{display:"block"}}>
    <defs>
      <radialGradient id={`g${uid}`}><stop offset="0%" stopColor={c2}/><stop offset="100%" stopColor="transparent"/></radialGradient>
      <filter id={`b${uid}`}><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <circle cx={cx} cy={cy} r={s*.4} fill={`url(#g${uid})`}/>
    <g filter={`url(#b${uid})`} opacity={0.3}>{render()}</g>
    {render()}
    <circle {...phaseDot(0)}/><circle {...phaseDot(1)}/><circle {...phaseDot(2)}/><circle {...phaseDot(3)}/>
    {showLabel&&<text x={cx} y={s-8} fill="#ffffff80" fontSize={10} textAnchor="middle" fontFamily="Arial">{type.toUpperCase()}</text>}
  </svg>
}

// ── In-app dialogs (v1.7.1) ── replace the phone's plain alert()/confirm() boxes ("The page at … says").
// notify(msg, {title, tone:"ok"|"warn"|"error"|"info", icon, action:{label, run}}) and ask(msg, {title, ok, danger}) return Promises.
const DLG={set:null};
const notify=(msg,opt)=>new Promise(res=>{const o={msg:String(msg||""),...(opt||{}),res};if(DLG.set)DLG.set(o);else{try{window.alert(o.msg)}catch{}res(true)}});
const ask=(msg,opt)=>new Promise(res=>{const o={msg:String(msg||""),confirm:true,...(opt||{}),res};if(DLG.set)DLG.set(o);else{let r=false;try{r=window.confirm(o.msg)}catch{}res(r)}});
const load=async()=>{try{const r=await window.storage.get("fs-v4");return r?JSON.parse(r.value):null}catch{return null}};
const save=async s=>{try{await window.storage.set("fs-v4",JSON.stringify(s))}catch{}};
// ── Cloud backup helpers (v1.2.0) ── fs-device-id = this phone's private backup code
const isUuid=s=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s||""));
const getDeviceId=()=>{try{let id=localStorage.getItem("fs-device-id");if(!isUuid(id)){id=(window.crypto&&typeof window.crypto.randomUUID==="function")?window.crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)});localStorage.setItem("fs-device-id",id)}return id.toLowerCase()}catch{return null}};
// ── Step detector (v1.2.1) ── works on TIME, so it counts the same on every phone's sensor speed.
// 1) removes gravity  2) smooths the movement signal  3) counts a step on each peak that is strong
// enough and 0.25-2 s after the previous one  4) only starts counting after 6 steps in a steady
// rhythm, so shaking, typing or picking up the phone doesn't add steps  5) fills one missed soft step.
// GPS distance filter (v1.4.2). Skips poor fixes, smooths the last 4 fixes and only counts distance once
// the smoothed position has moved at least max(12 m, accuracy) from the last counted point.
// The old method added every 1 m wobble, so slow walks showed about double the real distance.
const gpsMeters=(a,b)=>{const R=6371000,r=x=>x*Math.PI/180;const dLa=r(b.lat-a.lat),dLo=r(b.lon-a.lon);const q=Math.sin(dLa/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(q))};
const gpsStep=(st,f)=>{
  if(typeof f.acc==="number"&&f.acc>25)return 0;
  st.buf=(st.buf||[]).concat([f]).slice(-4);
  const n=st.buf.length;
  const sm={lat:st.buf.reduce((a,b)=>a+b.lat,0)/n,lon:st.buf.reduce((a,b)=>a+b.lon,0)/n,t:f.t,acc:Math.max(...st.buf.map(b=>typeof b.acc==="number"?b.acc:10))};
  if(!st.anchor){st.anchor=sm;return 0}
  const d=gpsMeters(st.anchor,sm),dt=(sm.t-st.anchor.t)/1000;
  if(dt<=0)return 0;
  if(d/dt>12){st.anchor=sm;return 0}
  if(typeof f.speed==="number"&&f.speed>=0&&f.speed<0.4&&d<25)return 0;
  if(d>=Math.max(12,Math.min(sm.acc,25))){st.m=(st.m||0)+d;st.anchor=sm;return d}
  return 0;
};
const makeStepDetector=()=>{
  let g=9.81,s1=0,s=0,p1=0,p2=0,lastT=0,lastStepT=0,avgPeak=1,avgGap=0,prevGap=0,armed=true,pending=0,walking=false,init=false;
  return(mag,t)=>{
    if(!init||t-lastT>500||t<lastT){g=mag;s1=0;s=0;p1=0;p2=0;lastT=t;init=true;return 0}
    const dt=t-lastT;lastT=t;if(dt<=0)return 0;
    g+=(mag-g)*(1-Math.exp(-dt/700));
    const k=1-Math.exp(-dt/45);
    s1+=((mag-g)-s1)*k;s+=(s1-s)*k;
    let out=0;
    if(s<0)armed=true;
    if(lastStepT&&t-lastStepT>2000){pending=0;prevGap=0;walking=false;avgPeak=1}
    const thr=Math.max(0.3,avgPeak*0.35);
    if(armed&&p1>thr&&p1>p2&&p1>=s){
      const gap=t-lastStepT;
      if(!lastStepT||gap>2000){armed=false;pending=1;prevGap=0;walking=false;lastStepT=t}
      else if(gap>=250&&!(walking&&gap<avgGap*0.55)){
        armed=false;avgPeak+=(Math.min(p1,8)-avgPeak)*0.2;
        if(walking){
          if(gap>avgGap*1.7&&gap<avgGap*2.3)out=2;
          else{out=1;avgGap+=(gap-avgGap)*0.2}
        }else{
          if(prevGap&&(gap<prevGap*0.6||gap>prevGap*1.7))pending=1;
          else pending++;
          prevGap=gap;
          if(pending>=6){walking=true;out=pending;pending=0;avgGap=gap}
        }
        lastStepT=t;
      }
    }
    p2=p1;p1=s;
    return out;
  };
};
const buildCloudBackup=user=>{const g=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch{return null}};return{v:1,u:user,measurements:g("fs-measurements"),goal:g("fs-goal"),routine:g("fs-routine"),savedReels:g("fs-saved-reels"),likedReels:g("fs-liked-reels")}};
// ── Personal coach helpers (v1.5.0) ── all local, nothing leaves the phone except what Pro AI calls send
const dayKey=d=>{const x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const weekStartKey=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return dayKey(x)};
const REM_TIMES=Array.from({length:29},(_,i)=>{const m=420+i*30;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")});
// Last 7 days, oldest → today: workouts from activityLog, steps/sleep/run from the saved daily totals
const buildDays=(u)=>{
  const log=u.activityLog||[];const stats=u.dayStats||[];const out=[];const WD=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  for(let i=6;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);const k=dayKey(d);
    const ws=log.filter(a=>a&&a.type==="workout"&&a.date&&dayKey(a.date)===k);
    const st=i===0?{s:u.steps||0,sl:u.sleepHours||0,r:u.runKm||0}:(stats.find(x=>x&&x.d===k)||{});
    out.push({k,d:WD[d.getDay()],w:ws.length,m:ws.reduce((a,b)=>a+Number(b.value||0),0),s:st.s||0,r:st.r||0,sl:st.sl||0});
  }
  return out;
};
// Today's mission adapts to how recent workouts felt. It never changes the level the user chose.
const LEVELS=["beginner","intermediate","advanced"];
const pickMission=(u,tweak)=>{
  const b=Math.max(0,LEVELS.indexOf(u.level||"beginner"));
  const ef=(u.effortLog||[]).filter(x=>x&&x.d&&Date.now()-new Date(x.d).getTime()<7*864e5).slice(0,2).map(x=>x.e);
  let li=b,adj=null;
  if(ef.length===2&&ef[0]==="easy"&&ef[1]==="easy"&&b<2){li=b+1;adj="up"}
  else if(ef[0]==="hard"){adj="down"}
  else if(tweak==="easier"){adj="rest"}
  else if(tweak==="harder"){adj="more"}
  const lvl=WORKOUTS_DB.filter(w=>w.difficulty===LEVELS[li]);
  const pool=lvl.length?lvl:WORKOUTS_DB;
  const dayNum=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000);
  let mission=pool[dayNum%pool.length];
  if(adj==="down"||adj==="rest"||adj==="more"){
    const sorted=[...pool].sort((a,c)=>a.duration-c.duration);
    const target=adj==="more"?sorted[sorted.length-1].duration:sorted[0].duration;
    const pick=sorted.filter(w=>w.duration===target);
    mission=pick[dayNum%pick.length];
  }
  return{mission,adj};
};
const COACH_TIPS={
  en:["Drink a glass of water before your workout.","Add protein to one meal today: dal, paneer, eggs, curd or chana.","A 10-minute walk after meals helps digestion.","Take the stairs once today. Easy steps, strong legs.","Sit tall: shoulders back, screen at eye level.","Aim for 7+ hours of sleep. Muscles grow while you rest.","Stretch your hips and hamstrings for 2 minutes tonight.","Get 10 minutes of morning sunlight for better mood and sleep."],
  hi:["Workout se pehle ek glass paani piyo.","Aaj ek meal mein protein add karo: dal, paneer, ande, dahi ya chana.","Khaane ke baad 10 minute walk, digestion ke liye best.","Aaj ek baar lift ki jagah seedhiyan lo.","Seedhe baitho: kandhe peeche, screen aankhon ke level par.","7+ ghante ki neend lo. Muscles aaram mein bante hain.","Raat ko 2 minute hips aur hamstrings stretch karo.","Subah 10 minute dhoop lo, mood aur neend dono better."],
};
const COACH_MILES=[3,7,14,21,30,50,75,100,150,200,250,300,365];
// Free, offline coach note. Always positive.
const localCoachNote=(u,days,lang,done,mission)=>{
  const hi=lang==="hi";const n=String(u.name||"").trim().split(/\s+/)[0]||"";const nm=n?", "+n:"";
  const today=days[days.length-1]||{};const wk=days.reduce((a,d)=>a+d.w,0);const st=u.streak||0;
  const dayNum=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000);
  const micro=COACH_TIPS[hi?"hi":"en"][dayNum%8];
  const ef=(u.effortLog||[])[0];const recentHard=ef&&ef.e==="hard"&&Date.now()-new Date(ef.d).getTime()<2*864e5;
  const lastW=[...days].reverse().findIndex(d=>d.w>0);const hr=new Date().getHours();
  const dur=mission?mission.duration:15;const goal=u.stepsGoal||10000;
  const T=(h,m,hh,mh)=>({headline:hi?hh:h,message:hi?mh:m,micro});
  if(done)return T("Today's win is in ✅",`${st}-day streak${nm}! Now help your body recover: water, a little stretching and a good night's sleep.`,"Aaj ki jeet ho gayi ✅",`${st}-din ki streak${nm}! Ab body ko recover karne do: paani, thodi stretching aur achhi neend.`);
  if(!(u.workoutsCompleted>0))return T("Your first step starts today \u{1F331}",`Today's mission is just ${dur} minutes, no equipment. That's all it takes to light your first streak${nm}.`,"Pehla step aaj \u{1F331}",`Aaj ka mission sirf ${dur} minute ka hai, koi equipment nahi. Bas itne se aapki pehli streak shuru${nm}.`);
  if(today.sl>0&&today.sl<6)return T("Go gentle today \u{1F634}",`You slept ${today.sl} hours. A lighter session and an early night will feel better than pushing hard.`,"Aaj halka rakho \u{1F634}",`Aap ${today.sl} ghante soye. Halka session aur jaldi sona, zyada push karne se better rahega.`);
  if(recentHard)return T("Lighter mission today \u{1F33F}","Your last workout felt tough, so today's mission is shorter. Showing up matters more than going hard.","Aaj halka mission \u{1F33F}","Pichla workout tough laga, isliye aaj ka mission chhota hai. Roz aana, zyada zor lagane se zyada zaroori hai.");
  if(st>0&&lastW<=1&&lastW>=0&&COACH_MILES.includes(st+1))return T(`Day ${st+1} is one workout away \u{1F3C6}`,`A ${st+1}-day streak is a real milestone${nm}. Today's ${dur}-minute mission gets you there.`,`Day ${st+1} bas ek workout door \u{1F3C6}`,`${st+1}-din ki streak ek bada milestone hai${nm}. Aaj ka ${dur}-minute mission aapko wahan le jayega.`);
  if(lastW<0||lastW>=2)return T("Fresh start today ☀️",`Your progress is safe${nm}. One short workout today brings your rhythm back.`,"Aaj fresh start ☀️",`Aapki progress safe hai${nm}. Aaj ek chhota workout aur rhythm wapas.`);
  if(hr>=17&&(today.s||0)<goal*0.5)return T("An evening walk would be perfect \u{1F6B6}",`You're at ${(today.s||0).toLocaleString()} steps. A 15-minute walk after dinner adds about 2,000 easy steps.`,"Evening walk perfect rahegi \u{1F6B6}",`Abhi ${(today.s||0).toLocaleString()} steps hain. Dinner ke baad 15 minute walk se lagbhag 2,000 steps aur.`);
  if(wk>=3)return T(`Strong week: ${wk} workouts \u{1F4AA}`,"You're building a real habit. Today's mission keeps the momentum going.",`Strong hafta: ${wk} workouts \u{1F4AA}`,"Aap ek asli habit bana rahe ho. Aaj ka mission momentum banaye rakhega.");
  if(st>0)return T("Keep the fire going \u{1F525}",`${st} days strong${nm}. ${dur} minutes today and it becomes ${st+1}.`,"Aag jalti rahe \u{1F525}",`${st} din strong${nm}. Aaj ${dur} minute aur ho jayega ${st+1}.`);
  return T("A good day to start \u{1F525}","Pick today's mission. One workout lights a new streak.","Shuru karne ka achha din \u{1F525}","Aaj ka mission chuno. Ek workout aur nayi streak shuru.");
};
// ── Check-ins + food (v1.6.0) ── all local; meal tags, sleep times and usual foods live inside fs-v4
const MEALS=[["breakfast","Breakfast","\u{1F373}"],["lunch","Lunch","\u{1F35B}"],["snack","Snacks","\u{1F34E}"],["dinner","Dinner","\u{1F37D}️"]];
const mealOf=d=>{const x=new Date(d||Date.now());const m=x.getHours()*60+x.getMinutes();return m<240?"dinner":m<660?"breakfast":m<960?"lunch":m<1110?"snack":"dinner"};
const mealOfItem=f=>(f&&f.meal)||mealOf(f&&f.date);
const kcalTarget=u=>Number(u.kcalGoal)>0?Number(u.kcalGoal):/lose/i.test(u.goal||"")?1800:/muscle/i.test(u.goal||"")?2400:2000;
const proteinTarget=u=>{const w=Number((()=>{try{return JSON.parse(localStorage.getItem("fs-measurements")||"{}").weight}catch{return 0}})())||0;return w>30?Math.round(w*(/muscle/i.test(u.goal||"")?1.6:1.0)):/muscle/i.test(u.goal||"")?100:60};
const KCAL_GOALS=Array.from({length:24},(_,i)=>1200+i*100);
const BED_TIMES=["21:00","21:30","22:00","22:30","23:00","23:30","00:00","00:30","01:00","01:30"];
const WAKE_TIMES=["04:30","05:00","05:30","06:00","06:30","07:00","07:30","08:00","08:30","09:00","09:30","10:00"];
const hmLabel=t=>{const m=hmToMin(t);return m===null?t:formatTime(m)};
const clockOf=d=>formatTime(d.getHours()*60+d.getMinutes());
const fmtDur=h=>{const t=Math.round(h*60);return Math.floor(t/60)+"h "+String(t%60).padStart(2,"0")+"m"};
const portionLabel=q=>q===0.5?"½":q===1.5?"1½":String(q);
// Morning sleep guess: the "Good night" tap if there was one, else the last time FitStreak was closed late in the evening.
// Always shown to the user to confirm; never logged on its own.
const sleepGuess=(u,now)=>{
  const n=now||new Date();const lim=n.getTime()-16*36e5;
  const ok=iso=>{if(!iso)return null;const d=new Date(iso);const t=d.getTime();if(!(t>lim&&t<n.getTime()-60*6e4))return null;const h=d.getHours();return(h>=19||h<4)?d:null};
  const tap=u.sleepCheck&&ok(u.sleepCheck.start);if(tap)return{bed:tap,src:"tap"};
  const hid=ok(u.lastHidden);if(hid)return{bed:hid,src:"phone"};
  return{bed:null,src:null};
};
const sleepStats=(u)=>{
  const log=(u.sleepLog||[]).filter(s=>s&&Number(s.value)>0).slice(0,7);const goal=Number(u.sleepGoal)||8;
  const avg=log.length?log.reduce((a,s)=>a+Number(s.value),0)/log.length:0;
  const debt=log.reduce((a,s)=>a+Math.max(0,goal-Number(s.value)),0);
  const beds=log.filter(s=>s.bed).map(s=>{const d=new Date(s.bed);let m=d.getHours()*60+d.getMinutes();if(m<720)m+=1440;return m});
  let spread=null;if(beds.length>=3){const mu=beds.reduce((a,b)=>a+b,0)/beds.length;spread=Math.sqrt(beds.reduce((a,b)=>a+(b-mu)**2,0)/beds.length)}
  return{avg,debt,spread,nights:log.length,goal};
};
const DU={name:"",goal:"",level:"",duration:15,gender:"",sport:"cricket",xp:0,streak:0,longestStreak:0,freezeTokens:1,lastActiveDate:null,lastOpenedDate:null,workoutsCompleted:0,totalMinutes:0,badges:["early_bird"],fitnessAge:0,realAge:0,joinedChallenges:[],shares:0,completedWorkoutIds:[],foodLog:[],foodLogTotal:0,steps:0,stepsGoal:10000,runKm:0,sleepHours:0,sleepGoal:8,sleepLog:[],activityLog:[],dayStats:[],effortLog:[],coachMemory:[],coachPrefs:{time:"auto",lang:"en",morning:true},checkins:{sleep:false,meals:false,wake:"07:00",bed:"23:00",asked:false,dismissed:{},ignored:{sleep:0,meal:0}},mealHist:{},mealTimes:{},sleepCheck:null,lastHidden:null,kcalGoal:0,water:0,waterGoal:8,journal:[],stepFilter:true,onboarded:false};

export default function App(){
  const[u,setU]=useState(DU);
  const[scr,setScr]=useState("loading");
  const[tab,setTab]=useState("home");
  const[pop,setPop]=useState(null);
  const[wa,setWa]=useState(null);
  const[fts,setFts]=useState(0);
  const[ftd,setFtd]=useState({});
  const[xpa,setXpa]=useState(null);
  const[ri,setRi]=useState(0);
  const[rp,setRp]=useState(false);
  const[lt,setLt]=useState("weekly");
  const[ei,setEi]=useState(0);
  const[tm,setTm]=useState(0);
  const[tr,setTr]=useState(false);
  const[fs,setFs]=useState("");
  const[fc,setFc]=useState("all");
  const[at,setAt]=useState("walk");
  const[si,setSi]=useState("");
  const[rni,setRni]=useState("");
  const[sli,setSli]=useState("");
  const[os,setOs]=useState(0);
  const[od,setOd]=useState({name:"",goal:"",level:"",duration:15});
  const[reelExIdx,setReelExIdx]=useState(0);
  const[manualFood,setManualFood]=useState({name:"",cuisine:"",grams:"",cal:""});
  const[pedoActive,setPedoActive]=useState(false);
  const[liveSteps,setLiveSteps]=useState(0);
  const[runActive,setRunActive]=useState(false);
  const[runDist,setRunDist]=useState(0);
  const[runTime,setRunTime]=useState(0);
  // Pro plan state
  // Pro plan state — supports trial + paid
  // fs-pro values: "trial" (7 days free) | "paid" (subscribed) | "expired" (needs to pay)
  // fs-pro-start: timestamp when trial/paid began
  const[proStatus,setProStatus]=useState(()=>{
    try{
      const status=localStorage.getItem("fs-pro")||"";
      const startStr=localStorage.getItem("fs-pro-start");
      const start=startStr?parseInt(startStr):0;
      
      // Grandfather: if user has old fs-pro="1", give them permanent paid status
      if(status==="1"){
        localStorage.setItem("fs-pro","paid");
        localStorage.setItem("fs-pro-start",String(Date.now()));
        return{tier:"paid",start:Date.now(),grandfathered:true};
      }
      
      if(status==="paid")return{tier:"paid",start,grandfathered:false};
      
      if(status==="trial"){
        // Check if trial expired (7 days = 604800000 ms)
        const now=Date.now();
        const elapsed=now-start;
        if(elapsed>7*86400000){
          localStorage.setItem("fs-pro","expired");
          return{tier:"expired",start,grandfathered:false};
        }
        return{tier:"trial",start,grandfathered:false};
      }
      
      if(status==="expired")return{tier:"expired",start,grandfathered:false};
      
      // First time user — auto-start 7-day trial
      const now=Date.now();
      localStorage.setItem("fs-pro","trial");
      localStorage.setItem("fs-pro-start",String(now));
      return{tier:"trial",start:now,grandfathered:false};
    }catch{return{tier:"expired",start:0,grandfathered:false}}
  });
  
  // Compatibility: isPro is true if tier is trial OR paid
  const isPro=proStatus.tier==="trial"||proStatus.tier==="paid";
  const setIsPro=(val)=>{
    if(val){
      const now=Date.now();
      setProStatus({tier:"paid",start:now,grandfathered:false});
      try{localStorage.setItem("fs-pro","paid");localStorage.setItem("fs-pro-start",String(now))}catch{}
    }else{
      setProStatus({tier:"expired",start:0,grandfathered:false});
      try{localStorage.setItem("fs-pro","expired")}catch{}
    }
  };
  
  // Trial days remaining (0 if not trialing)
  const trialDaysLeft=proStatus.tier==="trial"?Math.max(0,Math.ceil((7*86400000-(Date.now()-proStatus.start))/86400000)):0;
  const[showPaywall,setShowPaywall]=useState(false);
  const[paywallFeature,setPaywallFeature]=useState("");
  const[chatMessages,setChatMessages]=useState(()=>{try{return JSON.parse(localStorage.getItem("fs-chat")||"[]")}catch{return[]}});
  const[chatInput,setChatInput]=useState("");
  const[chatLoading,setChatLoading]=useState(false);
  const[dailyReport,setDailyReport]=useState(null);
  const[weeklyReport,setWeeklyReport]=useState(null);
  const[reportLoading,setReportLoading]=useState(false);
  const[workoutAnalysis,setWorkoutAnalysis]=useState(null);
  const[heartRate,setHeartRate]=useState({resting:"",max:""});
  const[bodyMeasurements,setBodyMeasurements]=useState(()=>{try{return JSON.parse(localStorage.getItem("fs-measurements")||"{}")}catch{return{}}});
  // AI Food Scanner + Posture Analyzer
  const[scanLoading,setScanLoading]=useState(false);
  const[scanResult,setScanResult]=useState(null);
  const[postureResult,setPostureResult]=useState(null);
  const[postureLoading,setPostureLoading]=useState(false);
  // AI Text Food Entry
  const[textFoodName,setTextFoodName]=useState("");
  const[textFoodQty,setTextFoodQty]=useState("");
  const[textFoodLoading,setTextFoodLoading]=useState(false);
  const[textFoodResult,setTextFoodResult]=useState(null);
  const[goalTarget,setGoalTarget]=useState(()=>{try{return JSON.parse(localStorage.getItem("fs-goal")||"null")}catch{return null}});
  const[proView,setProView]=useState("home");
  const[savedReels,setSavedReels]=useState(()=>{try{return JSON.parse(localStorage.getItem("fs-saved-reels")||"[]")}catch{return[]}});
  const[likedReels,setLikedReels]=useState(()=>{try{return JSON.parse(localStorage.getItem("fs-liked-reels")||"[]")}catch{return[]}});
  const[myRoutine,setMyRoutine]=useState(()=>{try{return JSON.parse(localStorage.getItem("fs-routine")||"[]")}catch{return[]}});
  const[homeView,setHomeView]=useState("today");
  const[showRoutine,setShowRoutine]=useState(false);
  const[wFilter,setWFilter]=useState("beginner");
  const pedometerRef=useRef({lastMag:0,stepThreshold:1.2,cooldown:0});
  const geoWatchRef=useRef(null);
  const runTimerRef=useRef(null);
  const lastPosRef=useRef(null);
  const touchStartRef=useRef({x:0,y:0,time:0});
  const wakeLockRef=useRef(null);
  const runDistRef=useRef(0);
  const tmr=useRef(null);

  useEffect(()=>{(async()=>{const s=await load();if(s&&s.onboarded){
    const td=new Date().toDateString();
    const la=s.lastActiveDate?new Date(s.lastActiveDate).toDateString():null;
    const lod=s.lastOpenedDate?new Date(s.lastOpenedDate).toDateString():null;
    const yd=new Date(Date.now()-864e5).toDateString();
    
    // Streak logic: only based on workout completion date
    if(la&&la!==td&&la!==yd){s.freezeTokens>0?s.freezeTokens--:(s.streak=0)}
    
    // Reset daily counters ONLY if last opened date differs from today
    // This prevents resets on every refresh
    if(lod&&lod!==td){
      // v1.5.0: keep the last 14 days of totals so the coach can see the week
      try{const pd={d:dayKey(s.lastOpenedDate),s:s.steps||0,sl:s.sleepHours||0,r:s.runKm||0,k:s.foodLogTotal||0,wt:s.water||0};s.dayStats=[...(s.dayStats||[]).filter(x=>x&&x.d!==pd.d),pd].slice(-35)}catch{} // v1.7.0: 35 days (training status) + water
      // v1.6.0: was yesterday's check-in answered? 3 ignored in a row → that check-in only every other day
      try{const c=s.checkins||{};if(c.sleep||c.meals){const ig={...(c.ignored||{})};if(c.sleep)ig.sleep=(s.sleepHours||0)>0?0:(ig.sleep||0)+1;if(c.meals)ig.meal=(s.foodLog||[]).length?0:(ig.meal||0)+1;s.checkins={...c,ignored:ig}}}catch{}
      s.foodLog=[];s.foodLogTotal=0;s.steps=0;s.stepsManual=0;s.runKm=0;s.sleepHours=0;s.water=0;
    }
    
    // Always update lastOpenedDate to today so next refresh won't reset
    s.lastOpenedDate=new Date().toISOString();
    
    setU({...DU,...s});setScr("app");
  }else setScr("onboarding")})()},[]);
  useEffect(()=>{if(u.onboarded)save(u)},[u]);
  useEffect(()=>{if(tr&&tm>0){tmr.current=setTimeout(()=>setTm(t=>t-1),1e3)}else if(tm===0&&tr)setTr(false);return()=>clearTimeout(tmr.current)},[tm,tr]);

  const axp=useCallback(a=>{const m=u.streak>=30?2:u.streak>=7?1.5:1;const t=Math.round(a*m);setXpa(t);setTimeout(()=>setXpa(null),2e3);setU(x=>{const nx=x.xp+t;const nb=[...x.badges];if(nx>=1e3&&!nb.includes("xp_1000"))nb.push("xp_1000");if(nx>=5e3&&!nb.includes("xp_5000"))nb.push("xp_5000");return{...x,xp:nx,badges:nb}})},[u.streak]);

  const cw=useCallback(w=>{const td=new Date().toDateString();setU(x=>{const la=x.lastActiveDate?new Date(x.lastActiveDate).toDateString():null;const ns=la===td?x.streak:x.streak+1;const nb=[...x.badges];const nc=x.workoutsCompleted+1;if(nc>=1&&!nb.includes("first_flame"))nb.push("first_flame");if(nc>=10&&!nb.includes("workouts_10"))nb.push("workouts_10");if(ns>=7&&!nb.includes("streak_7"))nb.push("streak_7");if(ns>=30&&!nb.includes("streak_30"))nb.push("streak_30");const newLog=[...(x.activityLog||[]),{type:"workout",value:w.duration,date:new Date().toISOString(),name:w.name}];return{...x,streak:ns,longestStreak:Math.max(x.longestStreak,ns),lastActiveDate:new Date().toISOString(),workoutsCompleted:nc,totalMinutes:x.totalMinutes+w.duration,badges:nb,completedWorkoutIds:[...x.completedWorkoutIds,w.id],activityLog:newLog}});axp(w.xp);setWa(null);setEi(0);setPop({type:"complete",w})},[axp]);

  const cfa=useCallback(d=>{const{pushups,flexibility,heartRate,weight,height,age}=d;const bmi=weight/((height/100)**2);const ps=Math.min(pushups/25,1)*30;const fls=Math.min(flexibility/40,1)*20;const hs=Math.min(Math.max(1-(heartRate-50)/60,0),1)*30;const bs=Math.min(Math.max(1-Math.abs(bmi-22)/10,0),1)*20;return Math.max(15,Math.min(Math.round(age-(ps+fls+hs+bs-50)*.4),age+20))},[]);

  // v1.6.0: every entry gets a meal tag and a portion; the user's usual foods per meal are remembered (≤10 per meal)
  const addFood=(f,meal,portion,quiet)=>{
    const q=Number(portion)||1;const now=new Date();const m=meal||mealOf(now);const sc=v=>Math.round((Number(v)||0)*q*10)/10;
    const item={...f,name:q===1?f.name:portionLabel(q)+"\u00D7 "+f.name,cal:Math.round((Number(f.cal)||0)*q),protein:sc(f.protein),carbs:sc(f.carbs),fat:sc(f.fat),portion:q,meal:m,date:now.toISOString(),id:Date.now()};
    const mins=now.getHours()*60+now.getMinutes();
    setU(x=>{const nl=[item,...(x.foodLog||[])];const nb=[...x.badges];if(nl.length>=10&&!nb.includes("food_tracker"))nb.push("food_tracker");
      const mh={...(x.mealHist||{})};const base={name:f.name,cal:Math.round(Number(f.cal)||0),protein:Number(f.protein)||0,carbs:Number(f.carbs)||0,fat:Number(f.fat)||0,serving:f.serving||"",region:f.region||""};
      const list=(mh[m]||[]).filter(e=>e&&e.name!==base.name);const old=(mh[m]||[]).find(e=>e&&e.name===base.name);
      mh[m]=[{...base,c:((old&&old.c)||0)+1,t:Date.now()},...list].sort((a,b)=>(b.c-a.c)||(b.t-a.t)).slice(0,10);
      const mt={...(x.mealTimes||{})};if((m==="breakfast"&&mins>=360&&mins<=690)||(m==="lunch"&&mins>=690&&mins<=960))mt[m]=[...(mt[m]||[]),mins].slice(-7);
      return{...x,foodLog:nl,foodLogTotal:(x.foodLogTotal||0)+item.cal,badges:nb,mealHist:mh,mealTimes:mt}});
    axp(5);if(!quiet)setPop({type:"food",f:item});
  };
  const removeFood=id=>setU(x=>{const nl=(x.foodLog||[]).filter(f=>f.id!==id);return{...x,foodLog:nl,foodLogTotal:nl.reduce((a,f)=>a+(Number(f.cal)||0),0)}});
  // v1.6.0 sleep check-in: hours + bedtime/wake (when known) + how the user feels
  // v1.7.0: also keeps a habit-journal line for the night (tags the user ticked + what FitStreak knows: workout / step goal yesterday)
  const logSleep=(h,bed,wake,feel,tags,asked)=>{const v=Math.round(Number(h)*10)/10;if(!(v>0))return;const e={type:"sleep",value:v,date:new Date().toISOString(),bed:bed?new Date(bed).toISOString():null,wake:wake?new Date(wake).toISOString():null,feel:feel||null};const today=dayKey(new Date());
    setU(x=>{const jr=x.journal||[];const old=jr.find(j=>j&&j.d===today);const j={d:today,sl:v,f:feel||(old&&old.f)||null,t:Array.isArray(tags)&&asked?tags:(old&&old.t)||[],q:!!asked||!!(old&&old.q),a:autoTagsFor(x,today)};
      return{...x,sleepHours:v,sleepLog:[e,...(x.sleepLog||[])].slice(0,14),activityLog:[e,...(x.activityLog||[])],sleepCheck:null,journal:[j,...jr.filter(z=>z&&z.d!==today)].slice(0,90)}});axp(10)};

  const logAct=(type,val)=>{const v=Number(val);const e={type,value:v,date:new Date().toISOString()};setU(x=>{const nl=[e,...(x.activityLog||[])];if(type==="walk")return{...x,steps:(x.steps||0)+v,stepsManual:(x.stepsManual||0)+v,activityLog:nl};if(type==="run")return{...x,runKm:Math.round(((x.runKm||0)+v)*100)/100,activityLog:nl};if(type==="sleep")return{...x,sleepHours:v,sleepLog:[e,...(x.sleepLog||[]).slice(0,6)],activityLog:nl};return x});axp(type==="sleep"?10:15)};

  // ── Wake Lock to keep screen on during tracking ──
  const requestWakeLock=async()=>{
    try{
      if("wakeLock" in navigator){
        wakeLockRef.current=await navigator.wakeLock.request("screen");
        wakeLockRef.current.addEventListener("release",()=>{});
      }
    }catch(e){console.warn("Wake lock failed:",e)}
  };
  const releaseWakeLock=async()=>{
    try{
      if(wakeLockRef.current){
        await wakeLockRef.current.release();
        wakeLockRef.current=null;
      }
    }catch(e){}
  };

  // ── Accelerometer pedometer ──
  const startPedometer=()=>{
    if(!window.DeviceMotionEvent){notify("This phone has no motion sensor FitStreak can use. You can still add steps yourself below.",{title:"Step counter not available",tone:"warn"});return}
    // Request permission on iOS 13+
    if(typeof DeviceMotionEvent.requestPermission==="function"){
      DeviceMotionEvent.requestPermission().then(r=>{if(r==="granted")initPedometer();else notify("Allow motion access so FitStreak can count your steps.",{title:"Motion access needed",tone:"warn"})}).catch(()=>notify("The motion sensor could not be turned on. Please try again.",{title:"Step counter",tone:"error"}));
    }else{initPedometer()}
  };
  const initPedometer=()=>{
    setPedoActive(true);setLiveSteps(0);
    requestWakeLock(); // Keep screen on while counting
    const detect=makeStepDetector();
    const handler=(e)=>{
      const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;
      const n=detect(Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z),performance.now());
      if(n>0)setLiveSteps(s=>s+n);
    };
    window.addEventListener("devicemotion",handler);
    pedometerRef.current.handler=handler;
  };
  const stopPedometer=()=>{
    if(pedometerRef.current.handler)window.removeEventListener("devicemotion",pedometerRef.current.handler);
    releaseWakeLock();
    setPedoActive(false);
    setLiveSteps(currentSteps=>{
      if(currentSteps>0)logAct("walk",currentSteps);
      return 0;
    });
  };

  // ── GPS run tracker — uses ref so distance stays accurate ──
  const startRun=()=>{
    if(hasBgRun()){let ok=false;try{ok=localStorage.getItem("fs-bgloc-ok")==="1"}catch{}if(!ok){setLocDisc(true);return}setRunStarting(true);nativeSend({type:"runStart",mode:"run"});return}
    if(!navigator.geolocation){notify("This device has no GPS FitStreak can use.",{title:"GPS not available",tone:"warn"});return}
    setRunActive(true);setRunDist(0);setRunTime(0);
    runDistRef.current=0;lastPosRef.current={m:0,buf:[],anchor:null};
    requestWakeLock(); // Keep screen on during run
    geoWatchRef.current=navigator.geolocation.watchPosition(
      (pos)=>{
        const{latitude:lat,longitude:lon,accuracy,speed}=pos.coords;
        if(!lastPosRef.current||!lastPosRef.current.buf)lastPosRef.current={m:0,buf:[],anchor:null};
        const added=gpsStep(lastPosRef.current,{lat,lon,acc:accuracy,speed,t:pos.timestamp||Date.now()});
        if(added>0){
          runDistRef.current=Math.round(lastPosRef.current.m)/1000;
          setRunDist(runDistRef.current);
        }
      },
      (err)=>{
        console.warn("GPS error:",err);
        if(err.code===1)notify("Allow location for FitStreak in your phone settings to measure your run.",{title:"Location permission needed",tone:"warn"});
        if(err.code===2)notify("Step outside or near a window and try again.",{title:"No GPS signal yet",tone:"warn"});
      },
      {enableHighAccuracy:true,maximumAge:0,timeout:15000}
    );
    runTimerRef.current=setInterval(()=>setRunTime(t=>t+1),1000);
  };
  const stopRun=()=>{
    if(hasBgRun()){nativeSend({type:"runStop"});return}
    if(geoWatchRef.current)navigator.geolocation.clearWatch(geoWatchRef.current);
    if(runTimerRef.current)clearInterval(runTimerRef.current);
    releaseWakeLock();
    setRunActive(false);
    const finalDist=runDistRef.current;
    if(finalDist>0)logAct("run",finalDist);
    runDistRef.current=0;
  };
  const haversine=(lat1,lon1,lat2,lon2)=>{const R=6371;const dLat=(lat2-lat1)*Math.PI/180;const dLon=(lon2-lon1)*Math.PI/180;const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))};
  const fmtTime=(s)=>`${Math.floor(s/60)}:${(s%60).toString().padStart(2,"0")}`;

  // ── NATIVE TRACKING (Android app 1.2.0+): Health Connect steps + locked-screen GPS runs ──
  // Old app versions don't set these flags, so the web counter/GPS above keeps working there.
  const[hc,setHc]=useState({available:false,granted:false,steps:0,needsUpdate:false,checked:false,sources:0,updatedAt:0,recs:false,walk:null,ignored:0,bouts:[]});
  const[hcBusy,setHcBusy]=useState(false);
  const refreshHC=()=>{setHcBusy(true);nativeSend({type:"hcReadSteps"});setTimeout(()=>setHcBusy(false),8000)};
  const[runStarting,setRunStarting]=useState(false);
  const[locDisc,setLocDisc]=useState(false); // Google Play "prominent disclosure" before background location
  const acceptLocDisc=()=>{try{localStorage.setItem("fs-bgloc-ok","1")}catch{}setLocDisc(false);setRunStarting(true);nativeSend({type:"runStart",mode:"run"})};
  const logActRef=useRef(logAct);logActRef.current=logAct;
  const hasHC=()=>typeof window!=="undefined"&&!!window.__FITSTREAK_HC__&&!!window.ReactNativeWebView;
  const hasBgRun=()=>typeof window!=="undefined"&&!!window.__FITSTREAK_BGRUN__&&!!window.ReactNativeWebView;
  const nativeSend=(m)=>{try{if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(m))}catch{}};
  const connectHC=()=>nativeSend({type:"hcConnect"});
  useEffect(()=>{
    const handler=(event)=>{try{
      const d=typeof event.data==="string"?JSON.parse(event.data):event.data;
      if(!d||!d.type)return;
      if(d.type==="hcResult"){
        const steps=Math.max(0,Math.round(Number(d.steps)||0));
        // v1.7.0: native 1.2.3+ also sends today's step records → keep only real walking (small moves around a room are ignored)
        const wf=Array.isArray(d.recs)?walkingSteps(d.recs):null;
        setHcBusy(false);
        setHc({available:!!d.available,granted:!!d.granted,steps,needsUpdate:!!d.needsUpdate,checked:true,sources:Number(d.sources)||0,updatedAt:Date.now(),recs:!!wf,walk:wf?wf.steps:null,ignored:wf?wf.ignored:0,bouts:wf?wf.bouts.slice(-60):[]});
        // Today's total = phone steps (walking only when the filter is on) + steps added by hand. It can go down when the phone corrects itself.
        if(d.granted&&d.ok!==false)setU(x=>{if(!x.onboarded)return x;const t=(wf&&x.stepFilter!==false?wf.steps:steps)+(x.stepsManual||0);return t!==(x.steps||0)?{...x,steps:t}:x});
      }
      if(d.type==="runUpdate"){
        setRunStarting(false);
        if(d.error){setRunActive(false);notify(d.error,{title:"Couldn't start tracking",tone:"warn"});return}
        setRunActive(!!d.active);
        if(d.active){setRunDist(Number(d.km)||0);setRunTime(Number(d.secs)||0)}
      }
      if(d.type==="runFinal"){
        setRunStarting(false);setRunActive(false);setRunDist(0);setRunTime(0);
        const km=Math.round((Number(d.km)||0)*100)/100;
        if(km>0)logActRef.current("run",km);
      }
    }catch{}};
    window.addEventListener("message",handler);
    document.addEventListener("message",handler);
    const t=setTimeout(()=>{if(hasHC())nativeSend({type:"hcStatus"});if(hasBgRun())nativeSend({type:"runStatus"})},800);
    return()=>{clearTimeout(t);window.removeEventListener("message",handler);document.removeEventListener("message",handler)};
  },[]);
  // Phone steps: refresh every minute and whenever FitStreak comes back on screen
  useEffect(()=>{
    if(!hc.granted)return;
    const read=()=>{if(document.visibilityState!=="hidden")nativeSend({type:"hcReadSteps"})};
    const iv=setInterval(read,60000);
    document.addEventListener("visibilitychange",read);
    return()=>{clearInterval(iv);document.removeEventListener("visibilitychange",read)};
  },[hc.granted]);
  // Opening the Activity screen asks for a fresh step count
  useEffect(()=>{if(tab==="activity"&&hc.granted)nativeSend({type:"hcReadSteps"})},[tab,hc.granted]);
  // Smooth clock between native updates (native sends the true time every 3 s)
  useEffect(()=>{if(!runActive||!hasBgRun())return;const iv=setInterval(()=>setRunTime(t=>t+1),1000);return()=>clearInterval(iv)},[runActive]);

  // ── Reels interactions: like, save, share, add to routine ──
  const toggleLikeReel=(reel)=>{
    setLikedReels(prev=>{
      const exists=prev.includes(reel.id);
      const next=exists?prev.filter(id=>id!==reel.id):[...prev,reel.id];
      try{localStorage.setItem("fs-liked-reels",JSON.stringify(next))}catch{}
      return next;
    });
    if(!likedReels.includes(reel.id))axp(2);
  };
  const toggleSaveReel=(reel)=>{
    setSavedReels(prev=>{
      const exists=prev.find(r=>r.id===reel.id);
      const next=exists?prev.filter(r=>r.id!==reel.id):[...prev,reel];
      try{localStorage.setItem("fs-saved-reels",JSON.stringify(next))}catch{}
      return next;
    });
  };
  const addReelToRoutine=(reel)=>{
    setMyRoutine(prev=>{
      if(prev.find(r=>r.id===reel.id)){setPop({type:"already",msg:"Already in your routine!"});return prev}
      const next=[...prev,{...reel,addedAt:Date.now()}];
      try{localStorage.setItem("fs-routine",JSON.stringify(next))}catch{}
      setPop({type:"added",r:reel});
      axp(5);
      return next;
    });
  };
  const removeFromRoutine=(reelId)=>{
    setMyRoutine(prev=>{
      const next=prev.filter(r=>r.id!==reelId);
      try{localStorage.setItem("fs-routine",JSON.stringify(next))}catch{}
      return next;
    });
  };
  const shareReel=async(reel)=>{
    const text=`Check out the "${reel.title}" follow-along on FitStreak! 💪 ${reel.duration}`;
    if(navigator.share){
      try{await navigator.share({title:reel.title,text,url:window.location.href});return}catch{}
    }
    if(window.ReactNativeWebView){
      try{window.ReactNativeWebView.postMessage(JSON.stringify({type:"share",title:reel.title,text,url:window.location.href}));return}catch{}
    }
    try{await navigator.clipboard.writeText(text);setPop({type:"copied"})}catch{setPop({type:"copied"})}
  };

  // ── NATIVE BRIDGE: open external URL (YouTube etc) ──
  const openExternal=(url)=>{
    if(window.ReactNativeWebView){
      window.ReactNativeWebView.postMessage(JSON.stringify({type:"openExternal",url}));
    }else{
      window.open(url,"_blank");
    }
  };

  // ── NATIVE BRIDGE: open camera for AI scanning ──
  // When inside native app, we ask native to open camera via expo-image-picker
  // Native sends base64 back via window.postMessage which we listen for
  const openCameraForScan=(purpose,exerciseName)=>{
    if(window.ReactNativeWebView){
      // Ask native to open camera
      window.ReactNativeWebView.postMessage(JSON.stringify({type:"openCamera",purpose,exerciseName:exerciseName||""}));
    }else{
      // In browser: use file input fallback (trigger hidden input)
      const input=document.getElementById(purpose==="food"?"food-camera-input":"posture-camera-input");
      if(input)input.click();
    }
  };

  // Listen for native camera results
  useEffect(()=>{
    const handler=(event)=>{
      try{
        const data=typeof event.data==="string"?JSON.parse(event.data):event.data;
        if(data.type==="cameraResult"&&data.base64){
          // Convert base64 to File-like object and call scanner
          const byteString=atob(data.base64);
          const ab=new ArrayBuffer(byteString.length);
          const ia=new Uint8Array(ab);
          for(let i=0;i<byteString.length;i++)ia[i]=byteString.charCodeAt(i);
          const blob=new Blob([ab],{type:"image/jpeg"});
          const file=new File([blob],"camera.jpg",{type:"image/jpeg"});
          if(data.purpose==="food")scanFood(file);
          if(data.purpose==="posture")analyzePosture(file,data.exerciseName||"");
        }
      }catch{}
    };
    window.addEventListener("message",handler);
    document.addEventListener("message",handler); // Android WebView uses document
    return()=>{window.removeEventListener("message",handler);document.removeEventListener("message",handler)};
  },[]);

  // ── PRO FEATURE GATING ──
  const requirePro=(featureName)=>{
    if(isPro)return true;
    setPaywallFeature(featureName);
    setShowPaywall(true);
    return false;
  };

  // ── FREE WEEKLY AI USAGE TRACKING ──
  // Non-Pro users get 1 free scan per week per feature (food + posture + text food)
  // Tracks last use timestamp, allows next use after 7 days
  const checkFreeWeeklyAccess=(featureKey)=>{
    if(isPro)return{allowed:true,daysLeft:0};
    try{
      const lastUseStr=localStorage.getItem(`fs-free-${featureKey}`);
      if(!lastUseStr)return{allowed:true,daysLeft:0}; // never used = allowed
      const lastUse=parseInt(lastUseStr);
      const elapsed=Date.now()-lastUse;
      const weekMs=7*86400000;
      if(elapsed>=weekMs)return{allowed:true,daysLeft:0};
      const daysLeft=Math.ceil((weekMs-elapsed)/86400000);
      return{allowed:false,daysLeft};
    }catch{return{allowed:true,daysLeft:0}}
  };
  const recordFreeWeeklyUse=(featureKey)=>{
    try{localStorage.setItem(`fs-free-${featureKey}`,String(Date.now()))}catch{}
  };
  const tryFeatureAccess=(featureKey,featureName)=>{
    if(isPro)return true;
    const{allowed,daysLeft}=checkFreeWeeklyAccess(featureKey);
    if(allowed){
      recordFreeWeeklyUse(featureKey);
      return true;
    }
    setPaywallFeature(`${featureName} (free weekly used \u2014 ${daysLeft}d left)`);
    setShowPaywall(true);
    return false;
  };

  // ── NOTIFICATIONS SYSTEM ──
  // Schedules local notifications via native bridge (only works in installed app, not browser)
  // Smart messages based on streak, trial status, and sport preference
  // v1.5.0 smart reminders, built by src/smartNotify.js from the user's own habits (always positive, max 2 a day)
  const workoutTimesOf=(x)=>(x.activityLog||[]).filter(a=>a&&a.type==="workout"&&a.date).map(a=>a.date).sort().reverse().slice(0,10);
  const ckKey=JSON.stringify([!!(u.checkins||{}).sleep,!!(u.checkins||{}).meals,(u.checkins||{}).wake||"",(u.checkins||{}).bed||""]);
  const notifState=()=>{
    const td=new Date().toDateString();const cp=challengeProgress();const cpr=u.coachPrefs||{};const ck=u.checkins||{};
    return{name:u.name,streak:u.streak||0,longestStreak:u.longestStreak||0,workoutsCompleted:u.workoutsCompleted||0,lastActiveDate:u.lastActiveDate,
      doneToday:!!u.lastActiveDate&&new Date(u.lastActiveDate).toDateString()===td,workoutTimes:workoutTimesOf(u),stepsToday:u.steps||0,stepsGoal:u.stepsGoal||10000,
      sport:u.sport,isPro,trialEndsAt:proStatus.tier==="trial"&&proStatus.start?proStatus.start+7*86400000:null,
      challenge:cp&&cp.started&&!cp.done?{left:cp.left}:null,
      prefs:{time:cpr.time&&cpr.time!=="auto"?cpr.time:null,lang:cpr.lang==="hi"?"hi":"en",morning:cpr.morning!==false},
      // v1.6.0 check-ins + evening summary (numbers are "so far": frozen when the app was last closed)
      checkins:{sleep:!!ck.sleep,meals:!!ck.meals,wake:ck.wake||"07:00",bed:ck.bed||"23:00"},mealTimes:u.mealTimes||{},ignored:ck.ignored||{},
      answered:{sleep:(u.sleepHours||0)>0,bed:bedTappedTonight(),breakfast:hasMealToday("breakfast"),lunch:hasMealToday("lunch"),dinner:hasMealToday("dinner")},
      summary:{steps:u.steps||0,workouts:(u.activityLog||[]).filter(a=>a&&a.type==="workout"&&a.date&&dayKey(a.date)===dayKey(new Date())).length,kcal:Math.round(u.foodLogTotal||0),sleep:u.sleepHours||0,run:u.runKm||0},
      goal:isPro?weekGoal():null};
  };
  const scheduleSmartNotifications=(extra=[])=>{
    if(!window.ReactNativeWebView||!window.__FITSTREAK_NOTIFICATIONS__)return;
    try{
      const notifications=buildPlan(notifState(),new Date()).map(n=>({identifier:n.identifier,title:n.title,body:n.body,fireDate:n.fireDate}));
      // Extra one-off items (e.g. the 5-sec test) are sent WITH the list, because native cancels everything before scheduling a new list.
      if(Array.isArray(extra)&&extra.length)notifications.push(...extra);
      window.ReactNativeWebView.postMessage(JSON.stringify({type:"scheduleNotifications",notifications}));
    }catch(e){console.warn("Notif schedule failed:",e)}
  };
  const notifRef=useRef(null);
  notifRef.current=scheduleSmartNotifications;
  
  // Diagnostic: schedule a one-off notification 5 seconds in the future.
  // Used in Profile screen to verify notifications actually fire on user's device.
  // Critical for ColorOS/MIUI users where scheduled notifications get killed by OS.
  const testNotification=()=>{
    if(!window.ReactNativeWebView){notify("The test reminder works only in the FitStreak app from Google Play.",{title:"Open the app"});return;}
    if(!window.__FITSTREAK_NOTIFICATIONS__){notify("This app version can't send reminders. Please update FitStreak from Google Play.",{title:"Update needed",tone:"warn"});return;}
    try{
      const fireDate=new Date(Date.now()+5000).toISOString();
      testPendingRef.current=true;
      // Send the test PLUS the normal daily reminders (so the test no longer wipes the 7 PM reminders)
      scheduleSmartNotifications([{
        identifier:"test-notif",
        title:"FitStreak Test \u26A1",
        body:"If you see this, notifications work! \u{1F525}",
        fireDate
      }]);
      notify("Lock your phone now and wait 10 seconds. A test reminder should appear.\n\nIf nothing shows up, your phone may be stopping background notifications. Follow the steps below the Test button.",{title:"Test reminder scheduled",tone:"ok",icon:"\u23F1\uFE0F"});
    }catch(e){notify("Something went wrong: "+e.message,{title:"Test didn't work",tone:"error"})}
  };
  
  // Request permission + schedule on first app open after onboarding
  const[notifAsked,setNotifAsked]=useState(()=>{try{return localStorage.getItem("fs-notif-asked")==="1"}catch{return false}});
  const testPendingRef=useRef(false); // true while waiting for native result of the test notification
  
  // ── APP UPDATE BANNER ──
  // Increment APP_VERSION when you push significant updates. Users will see a banner
  // to refresh the app. They tap "Update" → page reloads → fresh code from Vercel.
  const APP_VERSION="1.7.1"; // bump this when pushing major updates
  const[showUpdateBanner,setShowUpdateBanner]=useState(false);
  useEffect(()=>{
    try{
      const lastSeenVersion=localStorage.getItem("fs-app-version");
      if(lastSeenVersion&&lastSeenVersion!==APP_VERSION){
        setShowUpdateBanner(true);
      }
      // Always update stored version on app open if it's first time
      if(!lastSeenVersion){
        localStorage.setItem("fs-app-version",APP_VERSION);
      }
    }catch{}
  },[]);
  const dismissUpdate=()=>{
    try{localStorage.setItem("fs-app-version",APP_VERSION)}catch{}
    setShowUpdateBanner(false);
    // Force reload to fetch latest static assets
    window.location.reload();
  };
  useEffect(()=>{
    // Only run if in native app and onboarded
    if(!window.ReactNativeWebView||!u.onboarded||scr!=="app")return;
    
    // ALWAYS request permission on app open. Native side checks current status
    // and only shows the OS dialog if permission isn't already granted/denied.
    // We do NOT gate on notifAsked anymore — that flag was a footgun: if the user
    // missed the first dialog, they'd never see it again. Now: gate on actual
    // OS permission state via the native bridge response.
    window.ReactNativeWebView.postMessage(JSON.stringify({type:"requestNotificationPermission"}));
    
    // Listen for permission result
    const handler=(event)=>{
      try{
        const data=typeof event.data==="string"?JSON.parse(event.data):event.data;
        if(data.type==="notificationPermissionResult"){
          if(data.granted){
            // Only mark "asked" AFTER we know it was actually granted
            try{localStorage.setItem("fs-notif-asked","1")}catch{}
            setNotifAsked(true);
            scheduleSmartNotifications();
          }
        }
        // Native 1.1.2+ reports what it scheduled. Only shown after tapping the Test button.
        if(data.type==="notificationScheduleResult"&&testPendingRef.current){
          testPendingRef.current=false;
          if(data.failed>0||data.scheduled===0){
            notify("Scheduled: "+data.scheduled+" \u00B7 Failed: "+data.failed+"\nPermission: "+data.permission+(data.error?"\nError: "+data.error:"")+"\n\nPlease take a screenshot and send it to support.",{title:"Reminders couldn't be scheduled",tone:"warn"});
          }
        }
      }catch{}
    };
    window.addEventListener("message",handler);
    document.addEventListener("message",handler);
    
    
    return()=>{window.removeEventListener("message",handler);document.removeEventListener("message",handler)};
  },[u.onboarded,scr]);

  // ── CLOUD BACKUP (Supabase via /api/user-sync) ──
  // Each phone has a private backup code (fs-device-id). Progress auto-saves ~15 s after a change
  // and when the app goes to background. Restore on a new phone from Profile.
  // The Profile panel stays hidden until the server confirms backup works (Vercel env vars set).
  const[cloudReady,setCloudReady]=useState(()=>{try{return localStorage.getItem("fs-cloud-ready")==="1"}catch{return false}});
  const[cloudLast,setCloudLast]=useState(()=>{try{return localStorage.getItem("fs-cloud-last")||""}catch{return""}});
  const[cloudBusy,setCloudBusy]=useState(false);
  const[restoreCode,setRestoreCode]=useState("");
  const[restoreLoading,setRestoreLoading]=useState(false);
  const cloudTimerRef=useRef(null);
  const cloudLastBodyRef=useRef("");
  const cloudRestoringRef=useRef(false);
  const uLatestRef=useRef(u);
  // A payment that could not be saved to the database yet (e.g. server not configured) is kept
  // in fs-pay-pending and re-sent after the next successful backup.
  const sendPendingPayment=async()=>{
    try{
      const raw=localStorage.getItem("fs-pay-pending");if(!raw)return;
      const resp=await fetch("/api/record-payment",{method:"POST",headers:{"Content-Type":"application/json"},body:raw});
      if(resp.ok||resp.status===400)localStorage.removeItem("fs-pay-pending");
    }catch{}
  };
  const cloudSave=async(user,opts={})=>{
    try{
      if(cloudRestoringRef.current||!user||!user.onboarded)return false;
      const deviceId=getDeviceId();if(!deviceId)return false;
      const body=JSON.stringify({action:"save",deviceId,appVersion:APP_VERSION,name:user.name||"",data:buildCloudBackup(user)});
      if(!opts.force&&body===cloudLastBodyRef.current)return true;
      const resp=await fetch("/api/user-sync",{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:!!opts.background&&body.length<60000});
      if(resp.ok){
        cloudLastBodyRef.current=body;
        const t=new Date().toISOString();
        try{localStorage.setItem("fs-cloud-last",t);localStorage.setItem("fs-cloud-ready","1")}catch{}
        setCloudLast(t);setCloudReady(true);
        sendPendingPayment();
        return true;
      }
      if(resp.status===500){try{localStorage.setItem("fs-cloud-ready","0")}catch{};setCloudReady(false)}
      return false;
    }catch{return false}
  };
  useEffect(()=>{
    uLatestRef.current=u;
    if(!u.onboarded||scr!=="app")return;
    clearTimeout(cloudTimerRef.current);
    cloudTimerRef.current=setTimeout(()=>cloudSave(uLatestRef.current),15000);
    return()=>clearTimeout(cloudTimerRef.current);
  },[u,scr]);
  useEffect(()=>{
    const h=()=>{if(document.visibilityState==="hidden"&&uLatestRef.current?.onboarded)cloudSave(uLatestRef.current,{background:true})};
    document.addEventListener("visibilitychange",h);
    return()=>document.removeEventListener("visibilitychange",h);
  },[]);
  const cloudBackupNow=async()=>{
    setCloudBusy(true);
    const ok=await cloudSave(u,{force:true});
    setCloudBusy(false);
    notify(ok?"Your progress is saved. Use your backup code to bring it back on any phone.":"Check your internet and try again.",ok?{title:"Backed up",tone:"ok"}:{title:"Backup didn't finish",tone:"error"});
  };
  const copyBackupCode=async()=>{
    const code=getDeviceId()||"";
    try{await navigator.clipboard.writeText(code);setPop({type:"copied"})}catch{notify(code+"\n\nTake a screenshot and keep it safe.",{title:"Your backup code",icon:"\u{1F511}"})}
  };
  const cloudRestore=async()=>{
    const code=restoreCode.trim().toLowerCase();
    if(!isUuid(code)){notify("A backup code has 36 characters, like 1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",{title:"Check the code",tone:"warn"});return}
    if(code===getDeviceId()){notify("That is this phone's own backup code. Enter the code from your other phone.",{title:"Same phone",tone:"warn"});return}
    setRestoreLoading(true);
    try{
      const resp=await fetch("/api/user-sync",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"restore",deviceId:code})});
      const r=await resp.json().catch(()=>({}));
      if(!resp.ok||!r.success){notify(r.error||"Check the code and your internet, then try again.",{title:"Restore didn't work",tone:"error"});setRestoreLoading(false);return}
      const when=r.updatedAt?new Date(r.updatedAt).toLocaleString():"";
      if(!(await ask("Backup of \""+(r.name||"User")+"\""+(when?" (saved "+when+")":"")+" will REPLACE the progress on this phone.",{title:"Restore this backup?",ok:"Restore",danger:true}))){setRestoreLoading(false);return}
      cloudRestoringRef.current=true;clearTimeout(cloudTimerRef.current);
      const d=r.data||{};
      const put=(k,v)=>{try{if(v!==null&&v!==undefined)localStorage.setItem(k,JSON.stringify(v))}catch{}};
      put("fs-measurements",d.measurements);put("fs-goal",d.goal);put("fs-routine",d.routine);put("fs-saved-reels",d.savedReels);put("fs-liked-reels",d.likedReels);
      try{localStorage.setItem("fs-device-id",code)}catch{}
      // Pro comes back ONLY if the server has a verified Razorpay payment for this code
      if(r.pro){try{localStorage.setItem("fs-pro","paid");localStorage.setItem("fs-pro-start",String(Date.now()))}catch{}}
      if(d.u&&d.u.onboarded)await save({...DU,...d.u});
      await notify("Your progress is back. FitStreak will reload now.",{title:"Restored",tone:"ok"});
      window.location.reload();
    }catch(e){cloudRestoringRef.current=false;notify("Check your internet and try again.",{title:"Restore didn't work",tone:"error"});setRestoreLoading(false)}
  };

  // ── GOOGLE FIT INTEGRATION ──
  // Auto-syncs steps, distance, sleep from Google Fit (if user connected)
  // Native bridge handles OAuth flow + Fit API calls
  // Works only inside Android app (not web browser) and only after OAuth setup complete
  const[fitConnected,setFitConnected]=useState(()=>{try{return localStorage.getItem("fs-fit-connected")==="1"}catch{return false}});
  const[fitSyncing,setFitSyncing]=useState(false);
  const[fitLastSync,setFitLastSync]=useState(()=>{try{const v=localStorage.getItem("fs-fit-last-sync");return v?parseInt(v):0}catch{return 0}});
  
  const connectGoogleFit=()=>{
    if(!window.ReactNativeWebView){
      notify("Google Fit sync only works in the installed app. Please use the app on your phone.");
      return;
    }
    setFitSyncing(true);
    window.ReactNativeWebView.postMessage(JSON.stringify({type:"connectGoogleFit"}));
  };
  
  const syncGoogleFit=()=>{
    if(!window.ReactNativeWebView||!fitConnected)return;
    setFitSyncing(true);
    window.ReactNativeWebView.postMessage(JSON.stringify({type:"syncGoogleFit"}));
  };
  
  const disconnectGoogleFit=()=>{
    if(!window.ReactNativeWebView)return;
    window.ReactNativeWebView.postMessage(JSON.stringify({type:"disconnectGoogleFit"}));
    setFitConnected(false);
    try{localStorage.removeItem("fs-fit-connected");localStorage.removeItem("fs-fit-last-sync")}catch{}
  };
  
  // Listen for Google Fit results from native
  useEffect(()=>{
    if(!window.ReactNativeWebView)return;
    const handler=(event)=>{
      try{
        const data=typeof event.data==="string"?JSON.parse(event.data):event.data;
        
        if(data.type==="fitConnectResult"){
          setFitSyncing(false);
          if(data.success){
            setFitConnected(true);
            try{localStorage.setItem("fs-fit-connected","1")}catch{}
            // Trigger first sync immediately
            setTimeout(()=>syncGoogleFit(),500);
          }else{
            notify(`Could not connect Google Fit: ${data.error||"Unknown error"}`);
          }
        }
        
        if(data.type==="fitSyncResult"){
          setFitSyncing(false);
          if(data.success&&data.data){
            const{steps,distance,sleep}=data.data;
            // Update user state with fit data (only if greater than current — never overwrite manual)
            setU(x=>({
              ...x,
              steps:Math.max(x.steps||0,steps||0),
              runKm:Math.max(x.runKm||0,distance||0),
              sleepHours:sleep&&sleep>0?sleep:(x.sleepHours||0)
            }));
            const now=Date.now();
            setFitLastSync(now);
            try{localStorage.setItem("fs-fit-last-sync",String(now))}catch{}
          }
        }
      }catch{}
    };
    window.addEventListener("message",handler);
    document.addEventListener("message",handler);
    return()=>{window.removeEventListener("message",handler);document.removeEventListener("message",handler)};
  },[]);
  
  // Auto-sync every 15 minutes when app is open and Fit is connected
  useEffect(()=>{
    if(!fitConnected||!window.ReactNativeWebView)return;
    const interval=setInterval(()=>{
      const elapsed=Date.now()-fitLastSync;
      if(elapsed>15*60*1000){ // 15 min
        syncGoogleFit();
      }
    },60000); // check every minute
    // Sync once when first loaded (if last sync >15 min ago or never)
    const elapsed=Date.now()-fitLastSync;
    if(elapsed>15*60*1000)setTimeout(()=>syncGoogleFit(),3000);
    return()=>clearInterval(interval);
  },[fitConnected]);

  // ── RAZORPAY PAYMENT ──
  // RAZORPAY_ENABLED controls production vs demo mode
  // Set to true when Razorpay keys are added to Vercel env vars
  const RAZORPAY_ENABLED=true;
  
  const handlePayment=async(plan)=>{
    if(!RAZORPAY_ENABLED){
      // Demo mode: grant paid status directly
      alert(`🎉 You're on the waitlist for FitStreak Pro!\n\nWe'll email you the moment Pro launches with a 50% early-bird discount.\n\nFor now, you get FREE Pro access during our launch. Enjoy!`);
      setIsPro(true);
      setShowPaywall(false);
      return;
    }
    // Production: load Razorpay script if needed, then process
    if(!window.Razorpay){
      const script=document.createElement("script");
      script.src="https://checkout.razorpay.com/v1/checkout.js";
      script.onload=()=>processPayment(plan);
      script.onerror=()=>alert("Could not load payment gateway. Check your internet connection.");
      document.body.appendChild(script);
    }else{
      processPayment(plan);
    }
  };
  
  const processPayment=async(plan)=>{
    const amount=plan==="monthly"?9900:59900; // in paise
    try{
      // Step 1: Create order on backend (gets order_id + key_id from Vercel)
      const resp=await fetch("/api/create-order",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({amount,plan})
      });
      const order=await resp.json();
      if(!resp.ok||!order.order_id){
        alert(order.error||"Could not create order. Try again.");
        return;
      }
      
      // Step 2: Open Razorpay checkout modal
      const options={
        key:order.key_id, // Backend provides this, not hardcoded
        amount:order.amount,
        currency:order.currency,
        name:"FitStreak Pro",
        description:plan==="monthly"?"Monthly Pro Subscription":"Annual Pro Subscription (Save 50%)",
        order_id:order.order_id,
        handler:async(response)=>{
          // Step 3: Verify payment signature on backend
          try{
            const verifyResp=await fetch("/api/verify-payment",{
              method:"POST",
              headers:{"Content-Type":"application/json"},
              body:JSON.stringify({
                razorpay_order_id:response.razorpay_order_id,
                razorpay_payment_id:response.razorpay_payment_id,
                razorpay_signature:response.razorpay_signature
              })
            });
            const verifyData=await verifyResp.json();
            if(verifyData.success){
              // Only mark as Pro after backend confirms signature is valid
              setIsPro(true);
              setShowPaywall(false);
              setPop({type:"proSuccess",paymentId:response.razorpay_payment_id});
              // Save the payment in the database (fire-and-forget, never blocks Pro).
              // Kept in fs-pay-pending until the server confirms, then removed.
              try{
                const payRec=JSON.stringify({razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature,deviceId:getDeviceId(),plan});
                localStorage.setItem("fs-pay-pending",payRec);
                sendPendingPayment();
              }catch{}
            }else{
              setPop({type:"proError",title:"Payment Verification Failed",msg:"If you were charged, contact support with order ID: "+response.razorpay_order_id});
            }
          }catch(err){
            setPop({type:"proError",title:"Verification Error",msg:"Could not verify payment. Check your internet and contact support if charged."});
          }
        },
        prefill:{
          name:u.name||""
        },
        theme:{color:"#FF6B35"},
        modal:{
          ondismiss:()=>{
            // User closed the modal without paying
            console.log("Payment modal dismissed");
          }
        }
      };
      const rzp=new window.Razorpay(options);
      rzp.on("payment.failed",(response)=>{
        alert("Payment failed: "+(response.error?.description||"Unknown error")+". Please try again.");
      });
      rzp.open();
    }catch(e){
      console.error("Payment error:",e);
      alert("Payment setup failed. Check your internet connection and try again.");
    }
  };

  // ── PERSONAL MENTOR (v1.5.0) ── coach note, adaptive mission, weekly review + challenge, coach memory
  const[coachBusy,setCoachBusy]=useState(false);
  const[coachErr,setCoachErr]=useState("");
  const[weeklyBusy,setWeeklyBusy]=useState(false);
  const[weeklyErr,setWeeklyErr]=useState("");
  const[memOpen,setMemOpen]=useState(false);
  const coachTriedRef=useRef("");
  const coachLang=(u.coachPrefs&&u.coachPrefs.lang)==="hi"?"hi":"en";
  // v1.7.0: today's Energy can make the mission lighter (low) or longer (charged). The Pro coach's own pick wins.
  const todayEnergy=()=>{try{return energyFor(u,dayKey(new Date()))}catch{return null}};
  const missionTweak=()=>{const t=todayTweak();if(t)return t;const e=todayEnergy();return e&&!e.est?energyTweak(e.score):null};
  const isDoneToday=()=>!!u.lastActiveDate&&new Date(u.lastActiveDate).toDateString()===new Date().toDateString();
  const todayTweak=()=>u.coachNote&&u.coachNote.date===dayKey(new Date())&&u.coachNote.source==="ai"?u.coachNote.tweak:null;
  // Weekly challenge progress (counts only this challenge's week)
  const challengeProgress=()=>{
    const c=u.weekChallenge;if(!c||!c.week)return null;
    const cur=weekStartKey(new Date());if(c.week<cur)return null;
    const started=c.week<=cur;const today=dayKey(new Date());
    const wks=(u.activityLog||[]).filter(a=>a&&a.type==="workout"&&a.date&&weekStartKey(a.date)===c.week).length;
    const goal=Number(c.stepsGoal)||8000;let sd=0;
    if(started){(u.dayStats||[]).forEach(x=>{if(x&&x.d>=c.week&&x.d<today&&(x.s||0)>=goal)sd++});if((u.steps||0)>=goal)sd++}
    const tw=Number(c.workouts)||3,tsd=Number(c.stepsDays)||0;
    const end=new Date(c.week+"T00:00:00");end.setDate(end.getDate()+7);
    return{c,started,wks,tw,sd,tsd,goal,done:wks>=tw&&sd>=tsd,left:Math.max(0,tw-wks),daysLeft:Math.max(0,Math.ceil((end.getTime()-Date.now())/864e5))};
  };
  // What the AI coach sees: numbers only, no name, no photos
  const buildSnapshot=()=>{
    const days=buildDays(u);const now=new Date();const{mission}=pickMission(u,missionTweak());
    const a=Number(u.realAge)||0;const ageBand=!a?"unknown":a<25?"18-24":a<35?"25-34":a<45?"35-44":"45+";
    const byWeek={};(u.activityLog||[]).forEach(x=>{if(x&&x.type==="workout"&&x.date){const k=weekStartKey(x.date);byWeek[k]=(byWeek[k]||0)+1}});
    const cp=challengeProgress();
    return{v:1,profile:{goal:u.goal||"",level:u.level||"beginner",sport:u.sport||"",ageBand},
      streak:u.streak||0,longestStreak:u.longestStreak||0,workoutsCompleted:u.workoutsCompleted||0,lvl:Math.floor((u.xp||0)/500)+1,
      weekday:["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][now.getDay()],
      localTime:String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0"),
      today:{workoutDone:isDoneToday(),steps:u.steps||0,sleep:u.sleepHours||0,kcal:u.foodLogTotal||0},
      days:days.map(d=>({d:d.d,w:d.w,m:d.m,s:d.s,r:d.r,sl:d.sl})),
      effort:(u.effortLog||[]).slice(0,5).map(x=>x.e),
      mission:mission?{name:mission.name,duration:mission.duration,difficulty:mission.difficulty}:null,
      challenge:cp?{text:cp.c.text,progress:`${cp.wks}/${cp.tw} workouts, ${cp.sd}/${cp.tsd} step days`}:null,
      bestWeek:Math.max(0,...Object.values(byWeek)),memory:(u.coachMemory||[]).slice(0,12),lang:coachLang};
  };
  const fetchCoachNote=async(manual)=>{
    if(!isPro||coachBusy)return;
    setCoachBusy(true);setCoachErr("");
    try{
      const r=await fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"note",snapshot:buildSnapshot(),deviceId:getDeviceId()})});
      const d=await r.json().catch(()=>({}));
      if(r.ok&&d.note&&d.note.headline)setU(x=>({...x,coachNote:{...d.note,date:dayKey(new Date()),source:"ai",at:Date.now()}}));
      else if(manual)setCoachErr(d.error||"Your coach is busy right now. Try again in a minute.");
    }catch{if(manual)setCoachErr("No internet. Showing today's tip instead.")}
    setCoachBusy(false);
  };
  // Pro: one fresh AI note per day, fetched quietly after the app opens
  useEffect(()=>{
    if(scr!=="app"||!u.onboarded||!isPro)return;
    const today=dayKey(new Date());
    if(u.coachNote&&u.coachNote.date===today&&u.coachNote.source==="ai")return;
    if(coachTriedRef.current===today)return;
    coachTriedRef.current=today;
    const t=setTimeout(()=>fetchCoachNote(false),1500);
    return()=>clearTimeout(t);
  },[scr,u.onboarded,isPro]);
  const todayCoach=(mission)=>{
    const done=isDoneToday();const days=buildDays(u);
    const ai=u.coachNote&&u.coachNote.date===dayKey(new Date())&&u.coachNote.source==="ai"?u.coachNote:null;
    const loc=localCoachNote(u,days,coachLang,done,mission);
    if(done||!ai)return{...loc,micro:(ai&&ai.micro)||loc.micro,ai:false};
    return{headline:ai.headline,message:ai.message,micro:ai.micro||loc.micro,ai:true};
  };
  const fetchWeekly=async()=>{
    if(weeklyBusy)return;
    setWeeklyBusy(true);setWeeklyErr("");
    try{
      const r=await fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"weekly",snapshot:buildSnapshot(),deviceId:getDeviceId()})});
      const d=await r.json().catch(()=>({}));
      if(r.ok&&d.review&&d.review.title)setU(x=>({...x,weeklyReview:{...d.review,week:weekStartKey(new Date()),at:Date.now()}}));
      else setWeeklyErr(d.error||"Could not create your review. Please try again.");
    }catch{setWeeklyErr("No internet connection. Please try again.")}
    setWeeklyBusy(false);
  };
  // Accepted on a Sunday → the challenge is for the week starting tomorrow
  const acceptChallenge=()=>{
    const r=u.weeklyReview;if(!r||!r.challenge)return;
    const now=new Date();const wk=now.getDay()===0?weekStartKey(new Date(now.getTime()+864e5)):weekStartKey(now);
    setU(x=>({...x,weekChallenge:{...r.challenge,week:wk,accepted:Date.now(),claimed:false}}));
  };
  const claimChallenge=()=>{const cp=challengeProgress();if(!cp||!cp.done||cp.c.claimed)return;setU(x=>({...x,weekChallenge:{...x.weekChallenge,claimed:true}}));axp(50)};
  const rateEffort=(e)=>{const w=pop&&pop.w;setU(x=>({...x,effortLog:[{d:new Date().toISOString(),id:w?w.id:null,e},...(x.effortLog||[])].slice(0,20)}));setPop(p=>p?{...p,rated:e}:p)};
  const forgetMemory=(i)=>setU(x=>({...x,coachMemory:(x.coachMemory||[]).filter((_,j)=>j!==i)}));
  const setCoachPref=(k,v)=>setU(x=>({...x,coachPrefs:{...(x.coachPrefs||{}),[k]:v}}));
  // Reschedule smart reminders whenever something that changes them happens (and when the app goes to the background)
  useEffect(()=>{
    if(!window.ReactNativeWebView||!u.onboarded||scr!=="app")return;
    const t=setTimeout(()=>{if(notifRef.current)notifRef.current()},2500);
    return()=>clearTimeout(t);
  },[scr,u.onboarded,u.workoutsCompleted,u.lastActiveDate,u.streak,isPro,proStatus.tier,JSON.stringify(u.coachPrefs||{}),u.weekChallenge&&u.weekChallenge.week,u.weekChallenge&&u.weekChallenge.claimed,ckKey,(u.foodLog||[]).length,u.sleepHours,u.sleepCheck&&u.sleepCheck.start]);
  useEffect(()=>{
    // v1.6.0: also remember when the app was closed — the morning sleep guess uses it (stays on the phone + backup)
    const h=()=>{if(document.visibilityState!=="hidden")return;if(notifRef.current)notifRef.current();if(uLatestRef.current&&uLatestRef.current.onboarded)setU(x=>({...x,lastHidden:new Date().toISOString()}))};
    document.addEventListener("visibilitychange",h);
    return()=>document.removeEventListener("visibilitychange",h);
  },[]);

  // ── CHECK-INS + FOOD (v1.6.0) ── sleep "Good night" / "Good morning", meal questions, Pro weekly goal
  const[sheet,setSheet]=useState(null); // {type:"wake"|"bed"|"meal", meal}
  const[sheetPortion,setSheetPortion]=useState(1);
  const[sheetQuery,setSheetQuery]=useState("");
  const[sleepAdj,setSleepAdj]=useState({b:0,w:0});
  const[sleepFeel,setSleepFeel]=useState(null);
  // ── SCORES + JOURNAL + WATER + STEP FILTER (v1.7.0) ── all local maths in src/scores.js, nothing new leaves the phone
  const[insight,setInsight]=useState("energy"); // which score the Insights screen shows: energy | sleep | effort
  const[jTags,setJTags]=useState([]);           // habit-journal chips ticked in the Good morning sheet
  const[sleepPick,setSleepPick]=useState(0);     // hours picked in the Good morning sheet when there is no bedtime guess
  const[stepDetail,setStepDetail]=useState(false);
  const[dlg,setDlg]=useState(null);DLG.set=setDlg; // v1.7.1 in-app dialog (notify / ask)
  const[trendRange,setTrendRange]=useState(7);     // v1.7.1 Trends: 7 or 30 days
  const toggleJTag=k=>setJTags(t=>t.includes(k)?t.filter(x=>x!==k):[...t,k]);
  const addWater=d=>setU(x=>({...x,water:Math.max(0,Math.min(30,(x.water||0)+d))}));
  const setWaterGoal=g=>setU(x=>({...x,waterGoal:g}));
  const setJournalToday=tags=>{const today=dayKey(new Date());setU(x=>{const jr=x.journal||[];const old=jr.find(j=>j&&j.d===today);const j={d:today,sl:(old&&old.sl)||x.sleepHours||0,f:(old&&old.f)||null,t:tags,q:true,a:autoTagsFor(x,today)};return{...x,journal:[j,...jr.filter(z=>z&&z.d!==today)].slice(0,90)}})};
  const openInsight=k=>{setInsight(k);setTab("insight");try{window.scrollTo(0,0)}catch{}};
  // Walking-only steps need the step records that native app 1.2.3+ sends; older apps keep the phone total
  const setStepFilter=on=>setU(x=>{if(!hc.granted||!hc.recs)return{...x,stepFilter:on};const use=on&&typeof hc.walk==="number"?hc.walk:(hc.steps||0);return{...x,stepFilter:on,steps:use+(x.stepsManual||0)}});
  const[foodMode,setFoodMode]=useState("search");
  const[foodMeal,setFoodMeal]=useState(()=>mealOf(new Date()));
  const[foodPortion,setFoodPortion]=useState(1);
  const[indb,setIndb]=useState(null);
  const indbLoadRef=useRef(false);
  const sheetCheckRef=useRef(null);
  const hasMealToday=m=>(u.foodLog||[]).some(f=>f&&mealOfItem(f)===m);
  const bedTappedTonight=()=>{const sc=u.sleepCheck;if(!sc||!sc.start)return false;const d=new Date(sc.start);const t0=new Date();t0.setHours(16,0,0,0);if(new Date().getHours()<4)t0.setDate(t0.getDate()-1);return d.getTime()>=t0.getTime()};
  // Pro weekly goal: workouts vs target (the accepted weekly challenge, else by level), steps vs 7 × daily goal
  const weekGoal=()=>{
    const wk0=weekStartKey(new Date());const today=dayKey(new Date());const goal=u.stepsGoal||10000;
    const wk=(u.activityLog||[]).filter(a=>a&&a.type==="workout"&&a.date&&weekStartKey(a.date)===wk0).length;
    const cp=challengeProgress();const wkT=cp&&cp.started?cp.tw:(u.level==="advanced"?5:u.level==="intermediate"?4:3);
    let sw=u.steps||0,sd=(u.steps||0)>=goal?1:0;(u.dayStats||[]).forEach(x=>{if(x&&x.d>=wk0&&x.d<today){sw+=x.s||0;if((x.s||0)>=goal)sd++}});
    return{wk,wkT,sw,swT:goal*7,sd};
  };
  const setCheckin=(k,v)=>setU(x=>({...x,checkins:{...(x.checkins||{}),asked:true,[k]:v}}));
  const dismissSheet=(key)=>{const today=dayKey(new Date());setU(x=>{const c=x.checkins||{};const dis={};Object.entries(c.dismissed||{}).forEach(([k,v])=>{if(v===today)dis[k]=v});dis[key]=today;return{...x,checkins:{...c,asked:true,dismissed:dis}}});setSheet(null);setSheetQuery("")};
  const loadIndb=()=>{if(indb||indbLoadRef.current)return;indbLoadRef.current=true;import("./foodDbIndb.js").then(m=>setIndb(m.INDB_FOODS)).catch(()=>{indbLoadRef.current=false})};
  useEffect(()=>{if(tab==="food"||(sheet&&sheet.type==="meal"))loadIndb()},[tab,sheet]);
  // Food search: the hand-made list first, then the Indian Nutrient Databank dishes
  const searchFoods=(q,cat,limit)=>{
    const t=String(q||"").trim().toLowerCase();const hit=f=>!t||f.name.toLowerCase().includes(t)||(f.region||"").toLowerCase().includes(t);
    const a=FOOD_DB.filter(f=>(!cat||cat==="all"||f.category===cat)&&hit(f));
    const b=t||cat?(indb||[]).filter(f=>(!cat||cat==="all"||f.category===cat)&&hit(f)):[];
    return{main:a.slice(0,limit||30),more:b.slice(0,limit||30),moreCount:b.length};
  };
  const goodNight=()=>{setU(x=>({...x,sleepCheck:{start:new Date().toISOString()},checkins:{...(x.checkins||{}),asked:true}}));setSheet(null);setPop({type:"night"})};
  const openSleepSheet=()=>{setSleepAdj({b:0,w:0});setSleepFeel(null);setJTags([]);setSleepPick(0);setSheet({type:"wake",manual:true})};
  const openMealSheet=m=>{setSheetPortion(1);setSheetQuery("");setSheet({type:"meal",meal:m,manual:true})};
  // Which check-in sheet (if any) fits right now. Shown at most once per day each; never during a workout.
  const pickSheet=()=>{
    if(scr!=="app"||!u.onboarded||sheet||pop||showPaywall||["wo","ft"].includes(tab))return;
    const now=new Date();const h=now.getHours()*60+now.getMinutes();const ck=u.checkins||{};const today=dayKey(now);const seen=k=>(ck.dismissed||{})[k]===today;
    if(h>=240&&h<720&&!((u.sleepHours||0)>0)&&!seen("wake")&&(ck.sleep||(!ck.asked&&sleepGuess(u,now).bed))){setSleepAdj({b:0,w:0});setSleepFeel(null);setJTags([]);setSleepPick(0);setSheet({type:"wake"});return}
    const ct=checkinTimes({checkins:ck,mealTimes:u.mealTimes});
    if(ck.sleep){const bm=ct.bed<240?ct.bed+1440:ct.bed;const hm=h<240?h+1440:h;if(hm>=bm-45&&hm<=bm+120&&!bedTappedTonight()&&!seen("bed")){setSheet({type:"bed"});return}}
    if(ck.meals){
      for(const m of ["breakfast","lunch"])if(h>=ct[m]-30&&h<=ct[m]+150&&!hasMealToday(m)&&!seen(m)){openMealSheet(m);setSheet({type:"meal",meal:m});return}
      if(h>=1200&&h<=1410&&!hasMealToday("dinner")&&!seen("dinner")){openMealSheet("dinner");setSheet({type:"meal",meal:"dinner"});return}
    }
  };
  sheetCheckRef.current=pickSheet;
  useEffect(()=>{if(scr!=="app"||!u.onboarded)return;const t=setTimeout(()=>sheetCheckRef.current&&sheetCheckRef.current(),1200);return()=>clearTimeout(t)},[scr,u.onboarded]);
  useEffect(()=>{const h=()=>{if(document.visibilityState==="visible")setTimeout(()=>sheetCheckRef.current&&sheetCheckRef.current(),800)};document.addEventListener("visibilitychange",h);return()=>document.removeEventListener("visibilitychange",h)},[]);

  // ── AI COACH CHAT ── (v1.5.0: sends this week's numbers + what the user asked the coach to remember)
  const sendChatMessage=async(message)=>{
    if(!message.trim()||chatLoading)return;
    const userMsg={role:"user",content:message,time:Date.now()};
    const newMessages=[...chatMessages,userMsg];
    setChatMessages(newMessages);
    setChatInput("");
    setChatLoading(true);
    try{localStorage.setItem("fs-chat",JSON.stringify(newMessages.slice(-60)))}catch{}
    try{
      const resp=await fetch("/api/ai-coach",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({message,snapshot:buildSnapshot(),deviceId:getDeviceId(),history:newMessages.slice(-8).map(m=>({role:m.role,content:m.content}))})
      });
      const data=await resp.json().catch(()=>({}));
      if(!resp.ok||data.error||!data.reply){
        const errMsg={role:"assistant",content:typeof data.error==="string"&&data.error?data.error:"Sorry, I'm having trouble right now. Try again in a moment.",time:Date.now(),err:true};
        setChatMessages([...newMessages,errMsg]);
      }else{
        const cur=u.coachMemory||[];
        const noted=(Array.isArray(data.remember)?data.remember:[]).map(s=>String(s||"").trim().slice(0,90)).filter(s=>s&&!cur.some(c=>c.toLowerCase()===s.toLowerCase()));
        if(noted.length)setU(x=>({...x,coachMemory:[...(x.coachMemory||[]),...noted].slice(-12)}));
        const aiMsg={role:"assistant",content:data.reply,time:Date.now(),noted};
        const updated=[...newMessages,aiMsg];
        setChatMessages(updated);
        try{localStorage.setItem("fs-chat",JSON.stringify(updated.slice(-60)))}catch{}
      }
    }catch(e){
      const errMsg={role:"assistant",content:"Connection failed. Check your internet and try again.",time:Date.now(),err:true};
      setChatMessages([...newMessages,errMsg]);
    }
    setChatLoading(false);
  };

  // ── DAILY/WEEKLY REPORT GENERATOR ──
  const generateReport=async(type)=>{
    setReportLoading(true);
    try{
      const userData={
        name:u.name,goal:u.goal,level:u.level,
        streak:u.streak,xp:u.xp,
        steps:u.steps||0,runKm:u.runKm||0,sleepHours:u.sleepHours||0,
        caloriesEaten:u.foodLogTotal||0,
        workoutsCompleted:u.workoutsCompleted||0,
        recentFoods:(u.foodLog||[]).slice(0,5).map(f=>f.name),
        recentActivities:(u.activityLog||[]).slice(0,7).map(a=>`${a.type}:${a.value}`),
        heartRateResting:heartRate.resting,heartRateMax:heartRate.max,
        measurements:bodyMeasurements
      };
      const resp=await fetch("/api/generate-report",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({type,userData})
      });
      const data=await resp.json();
      if(data.error){
        if(type==="daily")setDailyReport({error:data.error});
        else setWeeklyReport({error:data.error});
      }else{
        if(type==="daily")setDailyReport(data.report);
        else setWeeklyReport(data.report);
      }
    }catch(e){
      const errReport={error:"Could not generate report. Try again."};
      if(type==="daily")setDailyReport(errReport);
      else setWeeklyReport(errReport);
    }
    setReportLoading(false);
  };

  // ── WORKOUT ANALYSIS ──
  const analyzeWorkout=async(workout)=>{
    try{
      const resp=await fetch("/api/analyze-workout",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          workoutName:workout.name,
          exercises:workout.exercises.map(e=>e.name),
          duration:workout.duration,
          difficulty:workout.difficulty,
          userLevel:u.level,
          userGoal:u.goal,
          totalWorkoutsCompleted:u.workoutsCompleted||0
        })
      });
      const data=await resp.json();
      if(data.analysis)setWorkoutAnalysis(data.analysis);
    }catch(e){console.error(e)}
  };

  // Save measurements
  const saveMeasurements=(m)=>{
    setBodyMeasurements(m);
    try{localStorage.setItem("fs-measurements",JSON.stringify(m))}catch{}
  };

  // Save goal
  const saveGoal=(g)=>{
    setGoalTarget(g);
    try{localStorage.setItem("fs-goal",JSON.stringify(g))}catch{}
  };

  // ── AI FOOD SCANNER — photo → calorie estimate ──
  const scanFood=async(file)=>{
    if(!file||scanLoading)return;
    setScanLoading(true);setScanResult(null);
    try{
      const base64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(",")[1]);r.onerror=rej;r.readAsDataURL(file)});
      const resp=await fetch("/api/scan-food",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({image:base64,mimeType:file.type||"image/jpeg"})
      });
      const data=await resp.json();
      if(data.error){setScanResult({error:data.error})}
      else{setScanResult(data)}
    }catch(e){setScanResult({error:"Scan failed. Try again."})}
    setScanLoading(false);
  };

  // ── AI POSTURE ANALYZER — photo → form feedback ──
  const analyzePosture=async(file,exerciseName)=>{
    if(!file||postureLoading)return;
    setPostureLoading(true);setPostureResult(null);
    try{
      const base64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(",")[1]);r.onerror=rej;r.readAsDataURL(file)});
      const resp=await fetch("/api/analyze-posture",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({image:base64,mimeType:file.type||"image/jpeg",exerciseName})
      });
      const data=await resp.json();
      if(data.error){setPostureResult({error:data.error})}
      else{setPostureResult(data)}
    }catch(e){setPostureResult({error:"Analysis failed. Try again."})}
    setPostureLoading(false);
  };

  // ── AI TEXT FOOD — type food name + quantity, AI calculates calories ──
  const analyzeFoodText=async()=>{
    if(!textFoodName.trim()||textFoodLoading)return;
    if(!tryFeatureAccess("foodtext","AI Food Calculator"))return;
    setTextFoodLoading(true);setTextFoodResult(null);
    try{
      const resp=await fetch("/api/analyze-food-text",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({foodName:textFoodName.trim(),quantity:textFoodQty.trim()||"1 serving"})
      });
      const data=await resp.json();
      if(data.error){setTextFoodResult({error:data.error})}
      else{setTextFoodResult(data)}
    }catch(e){setTextFoodResult({error:"Analysis failed. Try again."})}
    setTextFoodLoading(false);
  };

  // ── LOADING ──
  if(scr==="loading")return <div style={AS}><div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh"}}><div style={{textAlign:"center"}}><div style={{fontSize:48,marginBottom:12}}>{"\u26A1"}</div><p style={{color:"#b0b0b8"}}>Loading FitStreak...</p></div></div></div>;

  // ── ONBOARDING ──
  if(scr==="onboarding"){const steps=[
    <div key="0" style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",padding:32,textAlign:"center"}}><div style={{fontSize:72,marginBottom:16}}>{"\u26A1"}</div><h1 style={{fontSize:42,fontWeight:800,background:"linear-gradient(135deg,#FF6B35,#FFB84D)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",marginBottom:8,letterSpacing:-1}}>FitStreak</h1><p style={{fontSize:18,color:"#B4AEB8",marginBottom:48,maxWidth:280,lineHeight:1.5}}>Your fitness, gamified. Streaks, XP, compete.</p><button onClick={()=>setOs(1)} style={BP}>Get Started →</button></div>,
    <div key="1" style={OS}><p style={OL}>What should we call you?</p><input value={od.name} onChange={e=>setOd(d=>({...d,name:e.target.value}))} placeholder="Your name" style={IS}/><button disabled={!od.name.trim()} onClick={()=>setOs(2)} style={{...BP,opacity:od.name.trim()?1:.4}}>Next →</button></div>,
    <div key="2" style={OS}><p style={OL}>Your main goal?</p>{["Lose Fat \u{1F525}","Build Muscle \u{1F4AA}","Get Flexible \u{1F9D8}","Stay Active \u26A1"].map(g=><button key={g} onClick={()=>{setOd(d=>({...d,goal:g}));setOs(3)}} style={{...CB,background:od.goal===g?"#FF6B35":"#211E27",color:od.goal===g?"#fff":"#B4AEB8"}}>{g}</button>)}</div>,
    <div key="3" style={OS}><p style={OL}>Fitness level?</p>{[["Beginner \u{1F331}","beginner"],["Intermediate \u{1F4AB}","intermediate"],["Advanced \u{1F3C6}","advanced"]].map(([l,v])=><button key={v} onClick={()=>{setOd(d=>({...d,level:v}));setOs(4)}} style={{...CB,background:od.level===v?"#FF6B35":"#211E27",color:od.level===v?"#fff":"#B4AEB8"}}>{l}</button>)}</div>,
    <div key="4" style={OS}><p style={OL}>Workout duration?</p>{[5,10,15,20,30].map(d=><button key={d} onClick={()=>{setOd(x=>({...x,duration:d}));setOs(5)}} style={{...CB,background:od.duration===d?"#FF6B35":"#211E27",color:od.duration===d?"#fff":"#B4AEB8"}}>{d} min</button>)}</div>,
    <div key="5" style={{...OS,textAlign:"center"}}><div style={{fontSize:64,marginBottom:16}}>{"\u{1F680}"}</div><h2 style={{fontSize:28,fontWeight:800,color:"#F5F2EE",marginBottom:8}}>You're set, {od.name}!</h2><p style={{color:"#B4AEB8",marginBottom:32,fontSize:15}}>Let's build an unbreakable streak.</p><button onClick={()=>{setU({...DU,...od,onboarded:true});setScr("app")}} style={BP}>Start My Journey {"\u26A1"}</button></div>,
  ];return <div style={AS}><div style={G1}/><div style={G2}/>{steps[os]}</div>}

  // ── HOME — v1.3.0 "living flame" redesign ──
  const Home=()=>{
    const h=new Date().getHours();
    const gr=h<12?"Good morning":h<17?"Good afternoon":"Good evening";
    const sportMotivs=MOTIV[u.sport]||MOTIV.default;
    const q=sportMotivs[new Date().getDate()%sportMotivs.length];
    const tc=u.foodLogTotal||0;
    const log=u.activityLog||[];
    const todayStr=new Date().toDateString();
    // Week ring: Monday..Sunday, lit if a workout was completed that day
    const wd=(new Date().getDay()+6)%7;
    const monday=new Date();monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-wd);
    const doneDays=[0,1,2,3,4,5,6].map(i=>{const d=new Date(monday);d.setDate(d.getDate()+i);const ds=d.toDateString();return log.some(a=>a.type==="workout"&&new Date(a.date).toDateString()===ds)||(ds===todayStr&&u.lastActiveDate&&new Date(u.lastActiveDate).toDateString()===todayStr)});
    const doneToday=doneDays[wd];
    const ARCS=["M127.2 30.5 A88 88 0 0 1 180.7 56.2","M192.2 70.6 A88 88 0 0 1 205.4 128.5","M201.3 146.4 A88 88 0 0 1 164.3 192.9","M147.7 200.8 A88 88 0 0 1 88.3 200.8","M71.7 192.9 A88 88 0 0 1 34.7 146.4","M30.6 128.5 A88 88 0 0 1 43.8 70.6","M55.3 56.2 A88 88 0 0 1 108.8 30.5"];
    const LBL=[[165.7,18.9],[225.2,93.5],[204,186.6],[118,228],[32,186.6],[10.8,93.5],[70.3,18.9]];
    const DL=["M","T","W","T","F","S","S"];
    const DN=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
    const segColor=i=>doneDays[i]?"#FF6B35":i===wd?"#FFB84D":i<wd?"#3A3542":"rgba(255,255,255,0.1)";
    const ringLabel="This week: "+DN.map((d,i)=>d+(doneDays[i]?" done":i===wd?" is today":i<wd?" missed":" ahead")).join(", ");
    // Today's mission: one workout at the user's level, changes daily
    // v1.5.0: adapts to how recent workouts felt and to the Pro coach's tweak for today
    const{mission,adj:madj}=pickMission(u,missionTweak());
    const coach=todayCoach(mission);
    const cp=challengeProgress();
    // Level from XP (500 XP per level)
    const lvl=Math.floor((u.xp||0)/500)+1;
    // Today's vitals
    const todayMins=log.filter(a=>a.type==="workout"&&new Date(a.date).toDateString()===todayStr).reduce((s,a)=>s+Number(a.value||0),0);
    const burn=Math.round(todayMins*8);
    const steps=u.steps||0;
    const sleep=u.sleepHours||0;
    const C=88;
    const ring=(pct,color)=><svg viewBox="0 0 34 34" width="30" height="30" aria-hidden="true"><circle cx="17" cy="17" r="14" style={{fill:"none",stroke:"rgba(255,255,255,0.1)",strokeWidth:4}}/><circle cx="17" cy="17" r="14" transform="rotate(-90 17 17)" style={{fill:"none",stroke:color,strokeWidth:4,strokeLinecap:"round",strokeDasharray:`${Math.max(0.01,Math.min(pct,1))*C} ${C}`}}/></svg>;
    const vit=[
      {v:steps.toLocaleString(),l:"steps",p:steps/10000,c:"#FF6B35",go:()=>{setAt("walk");setTab("activity")}},
      {v:burn+" kcal",l:"workout burn",p:burn/300,c:"#FFB84D",go:()=>{const m=document.getElementById("fs-mission");if(m)m.scrollIntoView({behavior:"smooth",block:"center"})}},
      {v:sleep.toFixed(1)+" h",l:"sleep",p:sleep/8,c:"#8CC8FF",go:()=>{setAt("sleep");setTab("activity")}},
      {v:Math.round(tc).toLocaleString()+" kcal",l:"eaten",p:tc/2000,c:"#F5A3C7",go:()=>setTab("food")},
    ];
    // v1.7.0: today's three scores (phone-only, see src/scores.js)
    const tk=dayKey(new Date());const en=todayEnergy();const ssc=sleepScoreFor(u,tk);const efNow=effortOf(dayData(u,tk),u.stepsGoal);const efT=effortTarget(en&&!en.est?en.score:null);
    const eTw=!todayTweak()&&(madj==="rest"||madj==="more");
    const sRing=(val,color,center,label,sub,k,aria)=><button key={k} onClick={()=>openInsight(k)} aria-label={aria} style={{...SURF,borderRadius:20,padding:"12px 4px 10px",display:"flex",flexDirection:"column",alignItems:"center",gap:5,cursor:"pointer",color:"#F5F2EE",minWidth:0}}>
      <div style={{position:"relative",width:76,height:76}}>
        <svg viewBox="0 0 76 76" width="76" height="76" aria-hidden="true"><circle cx="38" cy="38" r="32" style={{fill:"none",stroke:"rgba(255,255,255,0.08)",strokeWidth:7}}/>{val!==null&&<circle cx="38" cy="38" r="32" transform="rotate(-90 38 38)" style={{fill:"none",stroke:color,strokeWidth:7,strokeLinecap:"round",strokeDasharray:`${Math.max(0.01,Math.min(val/100,1))*201} 201`,transition:"stroke-dasharray .6s ease"}}/>}</svg>
        <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,fontWeight:800,letterSpacing:-0.5,color:val===null?"#8F8894":"#F5F2EE"}}>{center}</div>
      </div>
      <span style={{fontSize:11,fontWeight:700,letterSpacing:1.2,color:"#B4AEB8"}}>{label}</span>
      <span style={{fontSize:11,fontWeight:600,color:val===null?"#8F8894":color,textAlign:"center",lineHeight:"14px",padding:"0 2px"}}>{sub}</span>
    </button>;
    const wg=u.waterGoal||8;const wn=u.water||0;
    const msg=doneToday?"Today is lit. See you tomorrow.":u.streak>0?`Finish today's workout to keep your ${u.streak}-day streak`:"Finish one workout to light a new streak";
    const SURF={background:"#16141B",border:"1px solid rgba(255,255,255,0.08)"};

    return <div className="screen-wrap" style={{padding:"0 20px",position:"relative",zIndex:1}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8,minHeight:48}}>
        <div>
          <p style={{fontSize:13,color:"#B4AEB8"}}>{gr}</p>
          <h1 style={{fontSize:22,fontWeight:700,color:"#F5F2EE"}}>{u.name}</h1>
        </div>
        <button onClick={()=>setTab("stats")} aria-label={`Level ${lvl}, ${(u.xp||0).toLocaleString()} XP`} style={{...SURF,display:"flex",alignItems:"center",gap:6,height:44,padding:"0 14px",borderRadius:22,color:"#F5F2EE",cursor:"pointer"}}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style={{fill:"#FFB84D"}}><path d="M13 2L5 14h6l-1 8 8-12h-6z"/></svg>
          <span style={{fontSize:13,fontWeight:600}}>Level {lvl}</span>
          <span style={{fontSize:12,color:"#B4AEB8"}}>{(u.xp||0).toLocaleString()} XP</span>
        </button>
      </div>

      {/* Trial status */}
      {proStatus.tier==="trial"&&trialDaysLeft<=3&&<button onClick={()=>setTab("pro")} style={{...SURF,width:"100%",borderRadius:16,padding:"12px 14px",marginBottom:8,cursor:"pointer",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center",color:"#F5F2EE"}}>
        <span style={{fontSize:13,fontWeight:600}}>Pro trial: {trialDaysLeft} day{trialDaysLeft!==1?"s":""} left</span>
        <span style={{fontSize:12,fontWeight:700,color:"#FFB84D"}}>Keep Pro</span>
      </button>}
      {proStatus.tier==="expired"&&<button onClick={()=>setTab("pro")} style={{...SURF,width:"100%",borderRadius:16,padding:"12px 14px",marginBottom:8,cursor:"pointer",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center",color:"#F5F2EE"}}>
        <span style={{fontSize:13,fontWeight:600}}>Trial ended. AI features are locked</span>
        <span style={{fontSize:12,fontWeight:700,color:"#FFB84D"}}>Unlock</span>
      </button>}

      {/* Streak flame + week ring */}
      <div style={{position:"relative",width:236,height:236,margin:"4px auto 0"}}>
        <div aria-hidden="true" style={{position:"absolute",top:-60,left:-60,width:356,height:356,background:"radial-gradient(circle, rgba(255,107,53,0.18) 0%, rgba(255,107,53,0) 62%)",pointerEvents:"none"}}/>
        <svg viewBox="0 0 236 236" width="236" height="236" role="img" aria-label={ringLabel} style={{position:"absolute",top:0,left:0}}>
          {ARCS.map((d,i)=><path key={i} d={d} className={i===wd&&!doneDays[i]?"fs-anim":""} style={{fill:"none",stroke:segColor(i),strokeWidth:12,strokeLinecap:"round",animation:i===wd&&!doneDays[i]?"ember 2.2s ease-in-out infinite":"none"}}/>)}
          {LBL.map(([x,y],i)=><text key={i} x={x} y={y} style={{fontSize:11,fontWeight:i===wd?700:600,fill:i===wd?"#FFB84D":i>wd?"#8F8894":"#F5F2EE",textAnchor:"middle",dominantBaseline:"central"}}>{DL[i]}</text>)}
        </svg>
        <div style={{position:"absolute",top:0,left:0,width:236,height:236,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2}}>
          <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true" className="fs-anim" style={{animation:u.streak>0||doneToday?"flick 1.8s ease-in-out infinite":"none",transformOrigin:"50% 90%",opacity:u.streak>0||doneToday?1:0.45}}>
            <path d="M12 2C12 6 17.5 8.5 17.5 14A5.5 6 0 0 1 6.5 14C6.5 11.5 7.6 9.8 9 8.6C9.1 10.6 9.9 11.8 11 12.2C11.2 8.8 10 5.5 12 2Z" style={{fill:"#FF6B35"}}/>
            <path d="M12 12.5C12 14.2 14.2 15 14.2 17A2.2 2.6 0 0 1 9.8 17C9.8 15.6 10.8 14.4 12 12.5Z" style={{fill:"#FFB84D"}}/>
          </svg>
          <span style={{fontSize:68,lineHeight:"68px",fontWeight:800,letterSpacing:-2,color:"#F5F2EE"}}>{u.streak}</span>
          <span style={{fontSize:12,fontWeight:600,letterSpacing:2,color:"#B4AEB8"}}>DAY STREAK</span>
        </div>
      </div>
      <p style={{textAlign:"center",fontSize:14,lineHeight:"20px",color:"#B4AEB8",margin:"8px 0 14px"}}>{msg}</p>

      {/* Today's scores (v1.7.0): Energy · Sleep · Effort — tap for details */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
        <span style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8"}}>{"TODAY'S SCORES"}</span>
        <button onClick={()=>openInsight("energy")} style={{background:"none",border:"none",color:"#8CC8FF",fontSize:12,fontWeight:700,cursor:"pointer",minHeight:32,padding:"0 4px"}}>{"Details ›"}</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8,marginBottom:12}}>
        {sRing(en?en.score:null,en?energyColor(en.score):"#7BD88F",en?(en.est?"~":"")+en.score:"--","ENERGY",en?energyLabel(en.score):"Log sleep","energy",en?`Energy ${en.score} of 100, ${energyLabel(en.score)}`:"Energy: log last night's sleep to see it")}
        {sRing(ssc?ssc.score:null,"#8CC8FF",ssc?String(ssc.score):"--","SLEEP",ssc?sleepLabel(ssc.score):"Not logged","sleep",ssc?`Sleep score ${ssc.score} of 100, ${sleepLabel(ssc.score)}`:"Sleep score: not logged yet")}
        {sRing(efNow,"#FF6B35",String(efNow),"EFFORT",effortLabel(efNow)+" \u00B7 aim "+efT,"effort",`Effort ${efNow} of 100, aim for about ${efT} today`)}
      </div>

      {/* Your week (v1.7.1): steps + sleep mini charts → Trends */}
      {(()=>{const wk=scoreHistory(u,7);const sv=wk.map(h=>h.steps).filter(v=>v!==null);const hv=wk.map(h=>h.hours).filter(v=>v!==null);
        const mini=(t,val,chart)=><div style={{flex:1,minWidth:0}}><p style={{fontSize:11,fontWeight:600,letterSpacing:1.2,color:"#B4AEB8"}}>{t}</p><p style={{fontSize:17,fontWeight:800,color:"#F5F2EE",margin:"2px 0 8px"}}>{val}</p>{chart}</div>;
        return <button onClick={()=>openInsight("trends")} aria-label="Your week: open trends" style={{...SURF,width:"100%",textAlign:"left",borderRadius:20,padding:"14px 14px 12px",marginBottom:12,cursor:"pointer",fontFamily:"inherit",color:"#F5F2EE"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><span style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8"}}>YOUR WEEK</span><span style={{fontSize:12,fontWeight:700,color:"#8CC8FF"}}>{"Trends ›"}</span></div>
          <div style={{display:"flex",gap:16}}>
            {mini("STEPS · AVG",sv.length?fmtK(sv.reduce((a,b)=>a+b,0)/sv.length):"--",barChart(wk,{key:"steps",color:"#FF6B35",goal:u.stepsGoal||10000,h:54,mini:true}))}
            {mini("SLEEP · AVG",hv.length?fmtDur(hv.reduce((a,b)=>a+b,0)/hv.length):"--",barChart(wk,{key:"hours",color:"#8CC8FF",goal:u.sleepGoal||8,max:Math.max((u.sleepGoal||8)*1.35,10),h:54,mini:true}))}
          </div>
        </button>})()}

      {/* Today's mission */}
      {mission&&<div id="fs-mission" style={{...SURF,borderRadius:24,padding:18,display:"flex",flexDirection:"column",gap:14,marginBottom:12}}>
        <div style={{display:"flex",flexDirection:"column",gap:4}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <span style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8"}}>{doneToday?"DONE TODAY · GO AGAIN?":"TODAY'S MISSION"}</span>
            <span style={{fontSize:12,fontWeight:700,color:"#FFB84D"}}>+{mission.xp} XP</span>
          </div>
          <h2 style={{fontSize:22,lineHeight:"28px",fontWeight:700,color:"#F5F2EE"}}>{mission.name}</h2>
          {madj&&<span style={{alignSelf:"flex-start",fontSize:11,fontWeight:600,color:madj==="up"||madj==="more"?"#7BD88F":"#8CC8FF",background:madj==="up"||madj==="more"?"rgba(123,216,143,0.12)":"rgba(140,200,255,0.12)",borderRadius:10,padding:"3px 8px"}}>{madj==="up"?"Stepped up for you \u{1F4AA}":eTw&&madj==="more"?"You're charged: a longer session \u{1F4AA}":eTw&&madj==="rest"?"Energy is low: lighter today \u{1F33F}":madj==="more"?"Coach's pick: a longer session":madj==="rest"?"Coach's pick: lighter today \u{1F33F}":"Lighter today, adjusted for you \u{1F33F}"}</span>}
          <p style={{fontSize:13,lineHeight:"18px",color:"#B4AEB8"}}>{mission.duration} min · {mission.exercises.length} exercises · no equipment</p>
        </div>
        <button onClick={()=>{setWa(mission);setEi(0);setTab("wo")}} style={{height:52,borderRadius:16,background:"#FF6B35",border:"none",color:"#1B0D06",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontSize:16,fontWeight:700,cursor:"pointer"}}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={{fill:"#1B0D06"}}><path d="M8 5l11 7-11 7z"/></svg>
          <span>Start workout</span>
        </button>
      </div>}

      {/* Your coach (v1.5.0): free daily note for everyone, personal AI note for Pro */}
      <div style={{...SURF,borderRadius:20,padding:16,marginBottom:12,background:coach.ai?"radial-gradient(circle at 90% 0%, rgba(140,200,255,0.14), rgba(140,200,255,0) 60%), #16141B":SURF.background}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:6,minHeight:32}}>
          <span style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8"}}>{"YOUR COACH"}{coach.ai?" · PERSONAL":""}</span>
          {isPro
            ?<button onClick={()=>fetchCoachNote(true)} disabled={coachBusy} style={{background:"none",border:"none",color:"#8CC8FF",fontSize:12,fontWeight:700,cursor:"pointer",minHeight:32,padding:"0 4px"}}>{coachBusy?"Thinking...":"Refresh"}</button>
            :<button onClick={()=>{setPaywallFeature("Personal AI Coach");setShowPaywall(true)}} style={{background:"none",border:"none",color:"#FFB84D",fontSize:12,fontWeight:700,cursor:"pointer",minHeight:32,padding:"0 4px"}}>{"Make it personal ✨"}</button>}
        </div>
        <h3 style={{fontSize:17,lineHeight:"22px",fontWeight:700,color:"#F5F2EE",marginBottom:4}}>{coach.headline}</h3>
        <p style={{fontSize:13,lineHeight:"19px",color:"#D9D4DC"}}>{coach.message}</p>
        {coach.micro&&<p style={{fontSize:12,lineHeight:"17px",color:"#FFB84D",marginTop:8}}>{"\u{1F4A1} "}{coach.micro}</p>}
        {coachErr&&<p style={{fontSize:11,color:"#B4AEB8",marginTop:6}}>{coachErr}</p>}
        {isPro&&<button onClick={()=>{setTab("pro");setProView("chat")}} style={{marginTop:10,background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"0 12px",minHeight:40,color:"#F5F2EE",fontSize:12,fontWeight:600,cursor:"pointer"}}>{"Ask your coach →"}</button>}
      </div>

      {/* Weekly challenge (v1.5.0) */}
      {cp&&<div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
          <span style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8"}}>{"WEEKLY CHALLENGE"}</span>
          <span style={{fontSize:11,fontWeight:600,color:"#B4AEB8"}}>{!cp.started?"Starts Monday":cp.c.claimed?"Completed":cp.daysLeft+" day"+(cp.daysLeft!==1?"s":"")+" left"}</span>
        </div>
        <p style={{fontSize:14,lineHeight:"20px",fontWeight:600,color:"#F5F2EE",marginBottom:10}}>{cp.c.text}</p>
        {[["Workouts",cp.wks,cp.tw,"#FF6B35"],...(cp.tsd>0?[[`Days with ${cp.goal.toLocaleString()}+ steps`,cp.sd,cp.tsd,"#8CC8FF"]]:[])].map(([l,v,t,c],i)=><div key={i} style={{marginBottom:8}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#B4AEB8",marginBottom:4}}><span>{l}</span><span style={{color:"#F5F2EE",fontWeight:700}}>{Math.min(v,t)}/{t}</span></div>
          <div style={{height:8,borderRadius:4,background:"rgba(255,255,255,0.08)",overflow:"hidden"}}><div style={{height:"100%",width:Math.min(100,Math.round(v/Math.max(1,t)*100))+"%",background:c,borderRadius:4}}/></div>
        </div>)}
        {cp.done&&!cp.c.claimed&&<button onClick={claimChallenge} style={{width:"100%",marginTop:4,height:44,borderRadius:14,background:"#FFB84D",border:"none",color:"#1B0D06",fontSize:14,fontWeight:800,cursor:"pointer"}}>{"Challenge complete! Claim +50 XP \u{1F3C6}"}</button>}
        {cp.done&&cp.c.claimed&&<p style={{fontSize:12,color:"#7BD88F",fontWeight:600}}>{"You did it! Proud of you \u{1F3C6}"}</p>}
      </div>}

      {/* Vitals */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:10,marginBottom:12}}>
        {vit.map((x,i)=><button key={i} onClick={x.go} style={{...SURF,borderRadius:18,padding:"12px 14px",display:"flex",alignItems:"center",gap:12,cursor:"pointer",textAlign:"left",color:"#F5F2EE",minHeight:64}}>
          {ring(x.p,x.c)}
          <span style={{display:"flex",flexDirection:"column",gap:1,minWidth:0}}>
            <span style={{fontSize:17,lineHeight:"20px",fontWeight:700}}>{x.v}</span>
            <span style={{fontSize:11,lineHeight:"14px",color:"#B4AEB8"}}>{x.l}</span>
          </span>
        </button>)}
      </div>

      {/* Water (v1.7.0) */}
      <div style={{...SURF,borderRadius:18,padding:"12px 14px",marginBottom:12,display:"flex",alignItems:"center",gap:12}}>
        {ring(wn/wg,"#5EC8E5")}
        <div style={{flex:1,minWidth:0}}>
          <p style={{fontSize:17,lineHeight:"20px",fontWeight:700,color:"#F5F2EE"}}>{wn} <span style={{fontSize:13,fontWeight:600,color:"#B4AEB8"}}>of {wg} glasses</span></p>
          <button onClick={()=>setWaterGoal(wg>=12?6:wg+2)} aria-label={`Water goal ${wg} glasses. Tap to change`} style={{background:"none",border:"none",padding:0,fontSize:11,lineHeight:"16px",color:wn>=wg?"#5EC8E5":"#B4AEB8",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>{wn>=wg?"Water goal done \u{1F4A7}":"Water \u00B7 1 glass = 250 ml \u00B7 goal "+wg}</button>
        </div>
        <button onClick={()=>addWater(-1)} disabled={!wn} aria-label="Remove one glass" style={{width:40,height:40,borderRadius:20,border:"1px solid rgba(255,255,255,0.12)",background:"#211E27",color:wn?"#F5F2EE":"#5A5560",fontSize:18,cursor:wn?"pointer":"default",flexShrink:0}}>{"\u2212"}</button>
        <button onClick={()=>addWater(1)} aria-label="Add one glass of water" style={{minHeight:40,padding:"0 14px",borderRadius:20,border:"none",background:"#5EC8E5",color:"#06232B",fontSize:13,fontWeight:800,cursor:"pointer",flexShrink:0}}>{"+ Glass"}</button>
      </div>

      {/* Streak freeze */}
      <div style={{display:"flex",alignItems:"center",gap:12,padding:"6px 4px",marginBottom:14,minHeight:48}}>
        <div style={{width:36,height:36,borderRadius:18,background:"rgba(140,200,255,0.12)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={{fill:"none",stroke:"#8CC8FF",strokeWidth:1.8,strokeLinecap:"round"}}><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg>
        </div>
        <div style={{display:"flex",flexDirection:"column"}}>
          <span style={{fontSize:14,lineHeight:"18px",fontWeight:600,color:"#F5F2EE"}}>{u.freezeTokens>0?`${u.freezeTokens} streak freeze${u.freezeTokens>1?"s":""} ready`:"No streak freeze left"}</span>
          <span style={{fontSize:12,lineHeight:"16px",color:"#B4AEB8"}}>{u.freezeTokens>0?"Covers one missed day automatically":"Longest streak so far: "+(u.longestStreak||0)+" days"}</span>
        </div>
      </div>

      {/* Daily motivation */}
      <div style={{...SURF,borderRadius:18,padding:16,marginBottom:14}}>
        <p style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8",marginBottom:6}}>DAILY MOTIVATION</p>
        <p style={{fontSize:14,color:"#F5F2EE",lineHeight:1.55}}>{q}</p>
      </div>

      {/* Fitness Age */}
      {u.fitnessAge===0?
        <button onClick={()=>{setFts(1);setFtd({});setTab("ft")}} style={{...SURF,width:"100%",borderRadius:18,padding:16,textAlign:"left",cursor:"pointer",marginBottom:20,display:"flex",justifyContent:"space-between",alignItems:"center",color:"#F5F2EE"}}>
          <span style={{display:"flex",flexDirection:"column",gap:2}}>
            <span style={{fontSize:16,fontWeight:700}}>Check your Fitness Age</span>
            <span style={{fontSize:12,color:"#B4AEB8"}}>60-second test · share with friends</span>
          </span>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{fill:"none",stroke:"#FFB84D",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}><path d="M9 5l7 7-7 7"/></svg>
        </button>
      :<div style={{...SURF,borderRadius:18,padding:16,marginBottom:20,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <p style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8"}}>FITNESS AGE</p>
            <div style={{display:"flex",alignItems:"baseline",gap:6,marginTop:2}}>
              <span style={{fontSize:30,fontWeight:800,color:u.fitnessAge<u.realAge?"#7CE0A3":"#FF8A7A"}}>{u.fitnessAge}</span>
              <span style={{fontSize:13,color:"#B4AEB8"}}>vs {u.realAge}</span>
            </div>
          </div>
          <button onClick={()=>{setFts(1);setFtd({});setTab("ft")}} style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:12,minHeight:44,padding:"0 14px",color:"#F5F2EE",fontSize:13,fontWeight:600,cursor:"pointer"}}>Retake</button>
        </div>}

      {/* All workouts */}
      <h2 style={{fontSize:17,fontWeight:700,color:"#F5F2EE",marginBottom:10}}>All workouts</h2>
      <div style={{display:"flex",gap:6,marginBottom:12,background:"#16141B",padding:4,borderRadius:14,border:"1px solid rgba(255,255,255,0.08)"}}>
        {[["beginner","Beginner"],["intermediate","Intermediate"],["advanced","Advanced"]].map(([id,label])=>
          <button key={id} onClick={()=>setWFilter(id)} style={{flex:1,minHeight:40,background:wFilter===id?"#FF6B35":"transparent",border:"none",borderRadius:10,color:wFilter===id?"#1B0D06":"#B4AEB8",fontSize:12,fontWeight:700,cursor:"pointer"}}>{label}</button>
        )}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:10}}>
        {WORKOUTS_DB.filter(w=>w.difficulty===wFilter).map(w=>
          <button key={w.id} onClick={()=>{setWa(w);setEi(0);setTab("wo")}} style={{...SURF,borderRadius:18,padding:14,textAlign:"left",cursor:"pointer",color:"#F5F2EE",display:"flex",flexDirection:"column",gap:6}}>
            <span style={{fontSize:11,fontWeight:600,letterSpacing:1,color:w.type==="hiit"?"#FF8A5C":w.type==="strength"?"#FFB84D":"#8CC8FF"}}>{w.type==="hiit"?"HIIT":w.type==="strength"?"STRENGTH":"FLEXIBILITY"}</span>
            <span style={{fontSize:14,fontWeight:700,lineHeight:1.3}}>{w.name}</span>
            <span style={{fontSize:12,color:"#B4AEB8"}}>{w.duration} min · +{w.xp} XP</span>
          </button>
        )}
      </div>
    </div>;
  };

  // ── WORKOUT PLAYER ──
  const Workout=()=>{if(!wa){setTab("home");return null}const ex=wa.exercises[ei];const pr=((ei+1)/wa.exercises.length)*100;
  return <div className="screen-wrap" style={{minHeight:"100vh",background:"#0B0A0E",padding:"0 16px",position:"relative",zIndex:1}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><button onClick={()=>{setWa(null);setTab("home")}} style={BB}>← Back</button><span style={{fontSize:13,color:"#B4AEB8"}}>{ei+1}/{wa.exercises.length}</span></div>
    <div style={{background:"#211E27",borderRadius:6,height:5,marginBottom:20,overflow:"hidden"}}><div style={{width:`${pr}%`,height:"100%",background:"#FF6B35",borderRadius:6,transition:"width .5s"}}/></div>
    <h1 style={{fontSize:22,fontWeight:800,color:"#F5F2EE",marginBottom:2}}>{wa.name}</h1>
    <p style={{fontSize:13,color:"#B4AEB8",marginBottom:16}}>{wa.duration}m · {wa.exercises.length} exercises</p>
    <div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.28), rgba(255,107,53,0) 62%), #16141B",borderRadius:20,padding:24,marginBottom:16,textAlign:"center",border:"1px solid rgba(255,255,255,0.08)"}}>
      <p style={{fontSize:12,color:"#FF6B35",fontWeight:600,textTransform:"uppercase",letterSpacing:1.5,marginBottom:6}}>Current Exercise</p>
      <div style={{display:"flex",justifyContent:"center",marginBottom:8}}><ExAnim type={ex.anim||"jj"} size={140}/></div>
      <h2 style={{fontSize:24,fontWeight:900,color:"#F5F2EE",marginBottom:10}}>{ex.name}</h2>
      <div style={{display:"flex",justifyContent:"center",gap:20,marginBottom:14}}>
        <div><span style={{fontSize:22,fontWeight:800,color:"#FF6B35"}}>{ex.sets}</span><p style={{fontSize:11,color:"#B4AEB8"}}>Sets</p></div>
        <div><span style={{fontSize:22,fontWeight:800,color:"#E94560"}}>{ex.reps}</span><p style={{fontSize:11,color:"#B4AEB8"}}>Reps</p></div>
        <div><span style={{fontSize:22,fontWeight:800,color:"#8CC8FF"}}>{ex.rest}s</span><p style={{fontSize:11,color:"#B4AEB8"}}>Rest</p></div>
      </div>
      <div style={{background:"rgba(255,255,255,0.06)",borderRadius:10,padding:10}}><p style={{fontSize:12,color:"#B4AEB8"}}>{"\u{1F4A1}"} {ex.tip}</p></div>
        <button onClick={()=>openExternal(`https://m.youtube.com/results?search_query=how+to+do+${encodeURIComponent(ex.name)}+exercise+proper+form`)} style={{display:"block",width:"100%",marginTop:10,background:"#FF000020",border:"1px solid #FF000040",borderRadius:10,padding:"8px 14px",textAlign:"center",color:"#ff4444",fontSize:13,fontWeight:600,cursor:"pointer"}}>{"\u25B6"} Watch Exercise Demo on YouTube</button>
        {/* AI Posture Analyzer — Peak Form Photo */}
        <div style={{marginTop:10,background:"#11998e08",border:"1px solid #11998e20",borderRadius:10,padding:10}}>
          <p style={{fontSize:11,color:"#7BD88F",fontWeight:700,marginBottom:4}}>{"\u{1F4F8}"} AI Form Check {!isPro&&"(Pro)"}</p>
          <p style={{fontSize:11,color:"#B4AEB8",lineHeight:1.5,marginBottom:8}}>Have someone take a photo from the <b style={{color:"#F5F2EE"}}>side view</b> while you hold the hardest position (bottom of squat, plank, etc.). AI checks your alignment.</p>
          <button onClick={()=>{if(!tryFeatureAccess("posture","AI Form Check"))return;openCameraForScan("posture",ex.name)}} disabled={postureLoading} style={{display:"block",width:"100%",background:isPro?"#FF6B35":"#211E27",borderRadius:10,padding:"10px 14px",textAlign:"center",cursor:isPro?"pointer":"default",border:isPro?"none":"1px solid rgba(255,255,255,0.08)"}}>
            <span style={{color:isPro?"#1B0D06":"#B4AEB8",fontSize:13,fontWeight:700}}>{postureLoading?"Analyzing form...":"\u{1F4F7} Snap Peak Form Photo"}</span>
            {!isPro&&<span style={{display:"block",fontSize:10,color:"#B4AEB8",marginTop:2}}>Pro feature – tap to unlock</span>}
          </button>
          {/* Hidden file input for browser fallback */}
          <input id="posture-camera-input" type="file" accept="image/*" capture="environment" onChange={e=>{if(e.target.files[0])analyzePosture(e.target.files[0],ex.name)}} style={{display:"none"}}/>
          {postureResult&&!postureResult.error&&<div style={{marginTop:8,background:"#11998e15",border:"1px solid #11998e30",borderRadius:10,padding:12}}>
            <p style={{fontSize:13,fontWeight:700,color:"#7BD88F",marginBottom:6}}>{"\u{1F3AF}"} Form Analysis: {postureResult.score}/10</p>
            <p style={{fontSize:12,color:"#F5F2EE",lineHeight:1.5,marginBottom:6}}>{postureResult.feedback}</p>
            {postureResult.corrections&&<div style={{background:"#FF6B3515",border:"1px solid #FF6B3530",borderRadius:8,padding:8,marginTop:6}}>
              <p style={{fontSize:11,fontWeight:700,color:"#FF6B35",marginBottom:4}}>{"\u26A0\uFE0F"} Corrections:</p>
              <p style={{fontSize:11,color:"#F5F2EE",lineHeight:1.5}}>{postureResult.corrections}</p>
            </div>}
            <button onClick={()=>setPostureResult(null)} style={{marginTop:8,background:"none",border:"none",color:"#B4AEB8",fontSize:11,cursor:"pointer"}}>Dismiss</button>
          </div>}
          {postureResult&&postureResult.error&&<p style={{fontSize:12,color:"#E94560",marginTop:6}}>{postureResult.error}</p>}
        </div>
    </div>
    <div style={{textAlign:"center",marginBottom:20}}>{tr?<div><p style={{fontSize:13,color:"#B4AEB8",marginBottom:6}}>Rest Timer</p><span style={{fontSize:44,fontWeight:900,color:"#FF6B35"}}>{tm}s</span></div>:<button onClick={()=>{setTm(ex.rest);setTr(true)}} style={{background:"#211E27",border:"1px solid #FF6B35",borderRadius:12,padding:"9px 22px",color:"#FF6B35",fontSize:13,fontWeight:600,cursor:"pointer"}}>Start Rest Timer ({ex.rest}s)</button>}</div>
    <div style={{display:"flex",gap:10}}>{ei>0&&<button onClick={()=>setEi(i=>i-1)} style={{...BS,flex:1}}>← Previous</button>}{ei<wa.exercises.length-1?<button onClick={()=>{setEi(i=>i+1);setTr(false)}} style={{...BP,flex:1}}>Next Exercise →</button>:<button onClick={()=>cw(wa)} style={{...BP,flex:1,background:"#FF6B35"}}>Complete {"\u2705"}</button>}</div>
  </div>};

  // ── FITNESS TEST ──
  const FTest=()=>{const ss=[null,{l:"Your Age",k:"age",p:"22",un:"years"},{l:"Height",k:"height",p:"170",un:"cm"},{l:"Weight",k:"weight",p:"65",un:"kg"},{l:"Push-ups in 30s",k:"pushups",p:"15",un:"reps"},{l:"Sit & Reach",k:"flexibility",p:"25",un:"cm"},{l:"Resting Heart Rate",k:"heartRate",p:"72",un:"BPM"}];
  if(fts===7){const fa=cfa(ftd);const diff=ftd.age-fa;const iy=diff>0;if(u.fitnessAge!==fa)setTimeout(()=>{setU(x=>{const nb=[...x.badges];if(!nb.includes("age_test"))nb.push("age_test");return{...x,fitnessAge:fa,realAge:ftd.age,badges:nb}});axp(30)},100);
  return <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,textAlign:"center",position:"relative",zIndex:1}}><div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.28), rgba(255,107,53,0) 62%), #16141B",borderRadius:24,padding:28,width:"100%",maxWidth:360,border:"1px solid rgba(255,255,255,0.08)",position:"relative",overflow:"hidden"}}><p style={{fontSize:11,color:"#B4AEB8",textTransform:"uppercase",letterSpacing:2,marginBottom:6}}>Your Fitness Age</p><div style={{fontSize:64,fontWeight:900,color:iy?"#7BD88F":"#E94560",lineHeight:1,marginBottom:8}}>{fa}</div><p style={{fontSize:15,color:"#B4AEB8",marginBottom:18}}>{iy?`\u{1F389} ${diff} years younger!`:`Body feels ${Math.abs(diff)}y older`}</p><div style={{background:"rgba(255,255,255,0.06)",borderRadius:12,padding:14,marginBottom:18,textAlign:"left"}}>{[["Age",ftd.age],["Push-ups",ftd.pushups],["HR",ftd.heartRate+" BPM"],["BMI",(ftd.weight/((ftd.height/100)**2)).toFixed(1)]].map(([l,v])=><div key={l} style={{display:"flex",justifyContent:"space-between",padding:"4px 0"}}><span style={{color:"#B4AEB8",fontSize:12}}>{l}</span><span style={{color:"#F5F2EE",fontSize:12,fontWeight:600}}>{v}</span></div>)}</div><button onClick={()=>{setU(x=>({...x,shares:x.shares+1}));setPop({type:"share",fa})}} style={{...BP,width:"100%",marginBottom:8,background:"#FF6B35"}}>Share {"\u{1F4E4}"}</button><button onClick={()=>setTab("home")} style={{...BS,width:"100%"}}>Back</button></div></div>}
  const step=ss[fts];
  return <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,position:"relative",zIndex:1}}>
    <button onClick={()=>fts===1?setTab("home"):setFts(s=>s-1)} style={{...BB,alignSelf:"flex-start",marginBottom:28}}>← Back</button>
    <div style={{width:"100%",maxWidth:360}}>
      <div style={{display:"flex",gap:4,marginBottom:28}}>{[1,2,3,4,5,6].map(i=><div key={i} style={{flex:1,height:4,borderRadius:2,background:i<=fts?"#FF6B35":"#211E27"}}/>)}</div>
      <p style={{fontSize:13,color:"#FF6B35",fontWeight:600,marginBottom:6}}>Step {fts}/6</p>
      <h2 style={{fontSize:22,fontWeight:800,color:"#F5F2EE",marginBottom:20}}>{step.l}</h2>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:28}}><input type="text" inputMode="numeric" pattern="[0-9]*" value={ftd[step.k]||""} onChange={e=>setFtd(d=>({...d,[step.k]:Number(e.target.value)}))} placeholder={`e.g. ${step.p}`} style={{...IS,flex:1}} autoFocus/><span style={{color:"#B4AEB8",fontSize:13,minWidth:36}}>{step.un}</span></div>
      <button disabled={!ftd[step.k]} onClick={()=>setFts(s=>s+1)} style={{...BP,width:"100%",opacity:ftd[step.k]?1:.4}}>{fts===6?"See My Fitness Age \u{1F9EC}":"Next →"}</button>
    </div>
  </div>};

  // ── EXPLORE REELS — ANIMATED FOLLOW ALONG ──
  const Explore=()=>{
    const r=REELS[ri];const anims=["jj","burpee","squat","mc","pu","plank","yoga","hk","crunch","lunge"];
    const currentEx=r.exercises[reelExIdx%r.exercises.length];
    const isLiked=likedReels.includes(r.id);
    const isSaved=savedReels.find(s=>s.id===r.id);
    const inRoutine=myRoutine.find(rt=>rt.id===r.id);
    
    // Show My Routine view
    if(showRoutine){
      return <div className="screen-wrap" style={{padding:"0 16px",position:"relative",zIndex:1,minHeight:"100vh"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
          <button onClick={()=>setShowRoutine(false)} style={BB}>{"\u2190"}</button>
          <h1 style={{fontSize:22,fontWeight:800,color:"#F5F2EE"}}>My Routine {"\u{1F4CB}"}</h1>
        </div>
        {myRoutine.length===0?<div style={{textAlign:"center",padding:"60px 20px"}}>
          <div style={{fontSize:48,marginBottom:12}}>{"\u{1F4CB}"}</div>
          <p style={{fontSize:15,color:"#F5F2EE",fontWeight:600,marginBottom:8}}>No workouts saved yet</p>
          <p style={{fontSize:13,color:"#B4AEB8",marginBottom:20}}>Add workouts from Explore to build your routine</p>
          <button onClick={()=>setShowRoutine(false)} style={{...BP,padding:"12px 24px"}}>Browse Workouts</button>
        </div>:
        <div>
          <p style={{fontSize:13,color:"#B4AEB8",marginBottom:14}}>{myRoutine.length} workout{myRoutine.length>1?"s":""} in your routine</p>
          {myRoutine.map((rt,idx)=>{
            const linkedWorkout=WORKOUTS_DB.find(w=>w.id===rt.workoutId);
            return <div key={rt.id} style={{background:"#16141B",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:14,marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                <div style={{flex:1,minWidth:0}}>
                  <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE",marginBottom:2}}>{rt.title}</p>
                  <p style={{fontSize:11,color:"#B4AEB8"}}>{rt.duration} · follow-along</p>
                </div>
                <button onClick={()=>removeFromRoutine(rt.id)} style={{background:"#E9456020",border:"1px solid #E9456040",borderRadius:8,padding:"4px 10px",color:"#E94560",fontSize:11,cursor:"pointer"}}>Remove</button>
              </div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:10}}>
                {rt.exercises.slice(0,4).map((ex,i)=><span key={i} style={{background:"#211E27",borderRadius:6,padding:"3px 8px",fontSize:10,color:"#B4AEB8"}}>{ex}</span>)}
              </div>
              {linkedWorkout&&<button onClick={()=>{setWa(linkedWorkout);setEi(0);setTab("wo");setShowRoutine(false)}} style={{...BP,width:"100%",fontSize:13,padding:"10px"}}>{"\u{1F4AA}"} Start This Workout</button>}
            </div>
          })}
        </div>}
      </div>;
    }
    
    return <div style={{height:"100vh",position:"relative",overflow:"hidden"}}><div style={{height:"100%",background:r.gradient,display:"flex",flexDirection:"column",justifyContent:"flex-end",padding:24,paddingBottom:100,position:"relative"}}>
      {/* Header with Back button */}
      <div style={{position:"absolute",top:16,left:16,right:16,display:"flex",justifyContent:"space-between",alignItems:"center",zIndex:5}}>
        <button onClick={()=>setTab("home")} style={{background:"#00000060",border:"1px solid #ffffff30",borderRadius:10,padding:"8px 12px",color:"#F5F2EE",fontSize:13,fontWeight:600,cursor:"pointer",backdropFilter:"blur(10px)",display:"flex",alignItems:"center",gap:4}}>{"\u2190"} Back</button>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
          <span style={{fontSize:11,color:"#ffffffcc",background:"#00000050",padding:"4px 8px",borderRadius:8}}>{ri+1}/{REELS.length}</span>
          <button onClick={()=>setShowRoutine(true)} style={{background:"#00000060",border:"1px solid #ffffff30",borderRadius:8,padding:"5px 10px",color:"#F5F2EE",fontSize:11,fontWeight:600,cursor:"pointer",backdropFilter:"blur(10px)"}}>{"\u{1F4CB}"} Routine ({myRoutine.length})</button>
        </div>
      </div>
      <div style={{position:"absolute",top:60,right:16,background:"#00000060",borderRadius:8,padding:"4px 10px",zIndex:5,backdropFilter:"blur(10px)"}}>
        <span style={{color:"#F5F2EE",fontSize:12,fontWeight:600}}>{"\u23F1"} {r.duration}</span>
      </div>

      {/* Main Content Area */}
      <div style={{position:"absolute",top:"12%",left:0,right:0,display:"flex",flexDirection:"column",alignItems:"center",zIndex:3}}>
        {rp ? (
          <div style={{textAlign:"center",width:"90%",maxWidth:360}}>
            <div style={{background:"#00000030",borderRadius:20,padding:"16px 0",marginBottom:12,backdropFilter:"blur(8px)"}}>
              <ExAnim type={anims[(ri+reelExIdx)%anims.length]} size={180} showLabel={false} />
            </div>
            <div style={{background:"#00000040",borderRadius:12,padding:10,marginBottom:10,backdropFilter:"blur(8px)"}}>
              <p style={{fontSize:11,color:"#ffffffaa",textTransform:"uppercase",letterSpacing:1.5,marginBottom:4}}>Now Showing</p>
              <p style={{fontSize:18,fontWeight:800,color:"#F5F2EE"}}>{currentEx}</p>
            </div>
            <div style={{textAlign:"left",padding:"0 8px",maxHeight:120,overflowY:"auto"}}>
              {r.exercises.map((ex,i) => (
                <button key={i} onClick={()=>setReelExIdx(i)} style={{display:"flex",alignItems:"center",gap:8,marginBottom:4,width:"100%",background:i===reelExIdx%r.exercises.length?"rgba(255,255,255,0.12)":"transparent",borderRadius:8,padding:"6px 10px",border:"none",cursor:"pointer"}}>
                  <div style={{width:22,height:22,borderRadius:"50%",background:i===reelExIdx%r.exercises.length?"#fff":"#ffffff30",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <span style={{fontSize:11,fontWeight:700,color:i===reelExIdx%r.exercises.length?"#000":"#fff"}}>{i+1}</span>
                  </div>
                  <span style={{color:i===reelExIdx%r.exercises.length?"#fff":"#ffffffcc",fontSize:13,fontWeight:i===reelExIdx%r.exercises.length?700:500}}>{ex}</span>
                </button>
              ))}
            </div>
            <button onClick={()=>setRp(false)} style={{marginTop:10,background:"rgba(255,255,255,0.08)",border:"1px solid #ffffff30",borderRadius:10,padding:"8px 20px",color:"#F5F2EE",fontSize:13,fontWeight:600,cursor:"pointer"}}>Stop Demo</button>
          </div>
        ) : (
          <div style={{textAlign:"center",cursor:"pointer"}} onClick={()=>{setRp(true);setReelExIdx(0)}}>
            <div style={{background:"#00000025",borderRadius:20,padding:20,marginBottom:12,backdropFilter:"blur(4px)",width:260,margin:"0 auto"}}>
              <ExAnim type={anims[ri%anims.length]} size={170} showLabel={false} />
            </div>
            <div style={{display:"inline-flex",alignItems:"center",gap:8,background:"#ffffff25",borderRadius:50,padding:"10px 24px",backdropFilter:"blur(10px)",border:"1px solid #ffffff30"}}>
              <span style={{fontSize:18}}>{"\u25B6"}</span>
              <span style={{color:"#F5F2EE",fontSize:14,fontWeight:700}}>Follow Along</span>
            </div>
            <p style={{color:"#ffffffbb",fontSize:11,marginTop:6}}>Tap to see exercises</p>
          </div>
        )}
      </div>

      {/* Bottom Info */}
      <div style={{position:"relative",zIndex:4}}>
        <h2 style={{fontSize:21,fontWeight:900,color:"#F5F2EE",marginBottom:3}}>{r.title}</h2>
        <p style={{fontSize:12,color:"#ffffffcc",marginBottom:8}}>{r.duration} · FitStreak follow-along</p>
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:12}}>
          {r.exercises.slice(0,3).map((ex,i) => <span key={i} style={{background:"rgba(255,255,255,0.12)",borderRadius:8,padding:"3px 8px",fontSize:10,color:"#F5F2EE"}}>{ex}</span>)}
        </div>
        <div style={{display:"flex",gap:6}}>
          <button onClick={()=>addReelToRoutine(r)} disabled={!!inRoutine} style={{flex:1,background:inRoutine?"#38ef7d40":"rgba(255,255,255,0.12)",backdropFilter:"blur(10px)",border:`1px solid ${inRoutine?"#38ef7d80":"#ffffff30"}`,borderRadius:10,padding:"10px 12px",color:"#F5F2EE",fontSize:12,fontWeight:700,cursor:inRoutine?"default":"pointer"}}>{inRoutine?"\u2713 In Routine":"+ Add to Routine"}</button>
          <button onClick={()=>{const w=WORKOUTS_DB.find(x=>x.id===r.workoutId)||WORKOUTS_DB[0];setWa(w);setEi(0);setTab("wo")}} style={{flex:1,background:"#ffffff40",backdropFilter:"blur(10px)",border:"1px solid #ffffff40",borderRadius:10,padding:"10px 12px",color:"#F5F2EE",fontSize:12,fontWeight:700,cursor:"pointer"}}>{"\u{1F4AA}"} Start</button>
        </div>
      </div>

      {/* Side actions — all functional */}
      <div style={{position:"absolute",right:12,bottom:130,display:"flex",flexDirection:"column",gap:14,alignItems:"center",zIndex:5}}>
        <button onClick={()=>toggleLikeReel(r)} style={{background:"none",border:"none",cursor:"pointer",textAlign:"center"}}>
          <div style={{fontSize:26,filter:isLiked?"none":"grayscale(0.3)"}}>{isLiked?"\u2764\uFE0F":"\u{1F90D}"}</div>
          <span style={{fontSize:10,color:"#ffffffcc",fontWeight:600}}>{isLiked?"Liked":"Like"}</span>
        </button>
        
        <button onClick={()=>shareReel(r)} style={{background:"none",border:"none",cursor:"pointer",textAlign:"center"}}>
          <div style={{fontSize:26}}>{"\u{1F4E4}"}</div>
          <span style={{fontSize:10,color:"#ffffffcc",fontWeight:600}}>Share</span>
        </button>
        <button onClick={()=>toggleSaveReel(r)} style={{background:"none",border:"none",cursor:"pointer",textAlign:"center"}}>
          <div style={{fontSize:26}}>{isSaved?"\u{1F516}":"\u{1F4D1}"}</div>
          <span style={{fontSize:10,color:isSaved?"#FFD700":"#ffffffcc",fontWeight:600}}>{isSaved?"Saved":"Save"}</span>
        </button>
      </div>
    </div>
    {/* Swipe navigation */}
    <div style={{position:"absolute",bottom:75,left:0,right:0,display:"flex",justifyContent:"center",gap:10,zIndex:6}}>
      <button disabled={ri===0} onClick={()=>{setRi(i=>i-1);setRp(false);setReelExIdx(0)}} style={{...SB,opacity:ri===0?.3:1}}>{"\u2191"}</button>
      <button disabled={ri===REELS.length-1} onClick={()=>{setRi(i=>i+1);setRp(false);setReelExIdx(0)}} style={{...SB,opacity:ri===REELS.length-1?.3:1}}>{"\u2193"}</button>
    </div></div>;
  };

  // ── FOOD TRACKER — Manual Entry + AI Lookup + Database ──
  // ── FOOD — v1.6.0 redesign: calorie ring, meals of the day, search incl. Indian Nutrient Databank dishes ──
  const Food=()=>{const cats=["all","breakfast","lunch","snack","drink","sweet","fruit"];const tl=u.foodLog||[];const tots=tl.reduce((a,f)=>({cal:a.cal+(Number(f.cal)||0),protein:a.protein+(Number(f.protein)||0),carbs:a.carbs+(Number(f.carbs)||0),fat:a.fat+(Number(f.fat)||0)}),{cal:0,protein:0,carbs:0,fat:0});
    const target=kcalTarget(u);const pT=proteinTarget(u);const left=target-Math.round(tots.cal);
    const R=54,C=2*Math.PI*R,pc=Math.min(tots.cal/target,1);
    const SURF={background:"#16141B",border:"1px solid rgba(255,255,255,0.08)"};
    const bar=(l,v,t,c)=><div style={{flex:1}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#B4AEB8",marginBottom:4}}><span>{l}</span><span style={{color:"#F5F2EE",fontWeight:600}}>{Math.round(v)}{t?"/"+t:""} g</span></div><div style={{height:6,borderRadius:3,background:"rgba(255,255,255,0.08)",overflow:"hidden"}}><div style={{width:`${Math.min(100,t?v/t*100:0)}%`,height:"100%",background:c,borderRadius:3}}/></div></div>;
    const chip=on=>({minHeight:36,padding:"0 12px",borderRadius:18,background:on?"#FF6B35":"#211E27",border:"1px solid "+(on?"#FF6B35":"rgba(255,255,255,0.08)"),color:on?"#1B0D06":"#B4AEB8",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0,fontFamily:"inherit"});
    const res=searchFoods(fs,fc,30);
    const addBtn=f=><button onClick={()=>addFood(f,foodMeal,foodPortion)} aria-label={"Add "+f.name} style={{background:"#FF6B35",border:"none",borderRadius:10,width:40,height:40,color:"#1B0D06",fontSize:20,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>+</button>;
    const item=(f,i,k)=><div key={k+i} style={{...SURF,borderRadius:14,padding:"10px 12px",marginBottom:8,display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}><div style={{flex:1,minWidth:0}}><p style={{fontSize:14,fontWeight:600,color:"#F5F2EE",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.name}</p><p style={{fontSize:11,color:"#8F8894",marginTop:2}}>{f.serving?f.serving+" · ":""}{f.region==="INDB"?"":f.region+" · "}P {f.protein}g · C {f.carbs}g · F {f.fat}g</p></div><span style={{fontSize:14,fontWeight:700,color:"#FF6B35",flexShrink:0}}>{Math.round(f.cal*foodPortion)}</span>{addBtn(f)}</div>;
  return <div className="screen-wrap" style={{padding:"0 16px",position:"relative",zIndex:1}}>
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}><button onClick={()=>setTab("home")} aria-label="Back to home" style={BB}>{"←"}</button><h1 style={{fontSize:22,fontWeight:800,color:"#F5F2EE"}}>Food</h1></div>

    {/* Today: calorie ring + macros */}
    <div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.26), rgba(255,107,53,0) 62%), #16141B",border:"1px solid rgba(255,255,255,0.08)",borderRadius:22,padding:18,marginBottom:12}}>
      <div style={{display:"flex",alignItems:"center",gap:16}}>
        <svg viewBox="0 0 132 132" width="124" height="124" aria-hidden="true" style={{flexShrink:0}}><circle cx="66" cy="66" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12"/><circle cx="66" cy="66" r={R} fill="none" stroke="#FF6B35" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C*(1-pc)} transform="rotate(-90 66 66)" style={{transition:"stroke-dashoffset .4s"}}/><text x="66" y="62" textAnchor="middle" fill="#F5F2EE" fontSize="26" fontWeight="800" fontFamily="Outfit,sans-serif">{Math.abs(left).toLocaleString("en-IN")}</text><text x="66" y="82" textAnchor="middle" fill="#B4AEB8" fontSize="12" fontFamily="Outfit,sans-serif">{left>=0?"kcal left":"kcal above"}</text></svg>
        <div style={{flex:1,minWidth:0}}>
          <p style={{fontSize:12,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8",textTransform:"uppercase"}}>Today</p>
          <p style={{fontSize:28,fontWeight:800,color:"#F5F2EE",lineHeight:1.1,marginTop:4}}>{Math.round(tots.cal).toLocaleString("en-IN")}<span style={{fontSize:13,color:"#B4AEB8",fontWeight:600}}> kcal eaten</span></p>
          <label style={{display:"flex",alignItems:"center",gap:6,marginTop:8,fontSize:12,color:"#B4AEB8"}}>Target
            <select value={u.kcalGoal||0} onChange={e=>setU(x=>({...x,kcalGoal:Number(e.target.value)}))} aria-label="Daily calorie target" style={{background:"#211E27",color:"#F5F2EE",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,minHeight:36,padding:"0 8px",fontSize:12}}>
              <option value={0}>{"Auto ("+kcalTarget({...u,kcalGoal:0})+")"}</option>{KCAL_GOALS.map(k=><option key={k} value={k}>{k} kcal</option>)}
            </select></label>
        </div>
      </div>
      <div style={{display:"flex",gap:12,marginTop:14}}>{bar("Protein",tots.protein,pT,"#7BD88F")}{bar("Carbs",tots.carbs,0,"#FFB84D")}{bar("Fat",tots.fat,0,"#F5A3C7")}</div>
    </div>

    {/* Meals of the day */}
    {MEALS.map(([m,l,e])=>{const items=tl.filter(f=>mealOfItem(f)===m);const kc=items.reduce((a,f)=>a+(Number(f.cal)||0),0);return <div key={m} style={{...SURF,borderRadius:18,padding:"10px 14px",marginBottom:8}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,minHeight:44}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:20}}>{e}</span><div><p style={{fontSize:15,fontWeight:700,color:"#F5F2EE"}}>{l}</p><p style={{fontSize:12,color:"#8F8894"}}>{items.length?Math.round(kc)+" kcal":"Nothing yet"}</p></div></div>
        <button onClick={()=>openMealSheet(m)} style={{minHeight:40,padding:"0 14px",borderRadius:20,background:"#211E27",border:"1px solid rgba(255,107,53,0.4)",color:"#FF6B35",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>+ Add</button>
      </div>
      {items.map(f=><div key={f.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,minHeight:40,borderTop:"1px solid rgba(255,255,255,0.06)"}}><span style={{fontSize:13,color:"#F5F2EE",flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.name}</span><span style={{fontSize:13,color:"#B4AEB8"}}>{Math.round(f.cal)} kcal</span><button onClick={()=>removeFood(f.id)} aria-label={"Remove "+f.name} style={{width:36,height:36,border:"none",background:"transparent",color:"#8F8894",fontSize:16,cursor:"pointer"}}>{"✕"}</button></div>)}
    </div>})}

    {/* Add food */}
    <div style={{...SURF,borderRadius:20,padding:14,marginTop:16,marginBottom:12}}>
      <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE",marginBottom:10}}>Add food</p>
      <p style={{fontSize:12,color:"#8F8894",marginBottom:6}}>Log to</p>
      <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:4,marginBottom:10}}>{MEALS.map(([m,l])=><button key={m} onClick={()=>setFoodMeal(m)} aria-pressed={foodMeal===m} style={chip(foodMeal===m)}>{l}</button>)}</div>
      <div role="tablist" style={{display:"grid",gridTemplateColumns:"repeat(4, minmax(0, 1fr))",gap:4,padding:4,borderRadius:14,background:"#211E27",marginBottom:12}}>{[["search","Search"],["scan","Scan"],["type","AI type"],["manual","Manual"]].map(([k,l])=><button key={k} role="tab" aria-selected={foodMode===k} onClick={()=>setFoodMode(k)} style={{minHeight:40,border:"none",borderRadius:10,background:foodMode===k?"#FF6B35":"transparent",color:foodMode===k?"#1B0D06":"#B4AEB8",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{l}</button>)}</div>
      {foodMode==="search"&&<div>
        <div style={{position:"relative",marginBottom:10}}><span style={{position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",fontSize:16}}>{"\u{1F50D}"}</span><input value={fs} onChange={e=>setFs(e.target.value)} placeholder={"Search "+(indb?(FOOD_DB.length+indb.length).toLocaleString("en-IN"):"1,000")+"+ Indian foods"} aria-label="Search foods" style={{...IS,paddingLeft:40}}/></div>
        <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:6,marginBottom:6}}>{cats.map(c=><button key={c} onClick={()=>setFc(c)} style={chip(fc===c)}>{c==="all"?"All":c[0].toUpperCase()+c.slice(1)}</button>)}</div>
        <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:10}}><span style={{fontSize:12,color:"#8F8894",marginRight:2}}>Portion</span>{[0.5,1,1.5,2].map(q=><button key={q} onClick={()=>setFoodPortion(q)} aria-pressed={foodPortion===q} style={chip(foodPortion===q)}>{portionLabel(q)}{"×"}</button>)}</div>
        <div style={{maxHeight:420,overflowY:"auto"}}>
          {res.main.map((f,i)=>item(f,i,"m"))}
          {res.more.length>0&&<p style={{fontSize:12,fontWeight:700,letterSpacing:1,color:"#8F8894",textTransform:"uppercase",margin:"10px 0 8px"}}>More Indian dishes ({res.moreCount})</p>}
          {res.more.map((f,i)=>item(f,i,"x"))}
          {!res.main.length&&!res.more.length&&<p style={{textAlign:"center",color:"#B4AEB8",padding:24,fontSize:14}}>{indb?"No match. Try “AI type” for any dish.":"Loading more dishes..."}</p>}
        </div>
        <p style={{fontSize:10,color:"#8F8894",lineHeight:1.5,marginTop:8}}>More dishes: Indian Nutrient Databank (INDB), Vijayakumar et al., Curr Dev Nutr 2024. Values are estimates per serving.</p>
      </div>}
      {foodMode==="scan"&&<div>
    {/* AI Food Scanner — Pro feature with 1 free/week */}
    <div style={{background:"rgba(255,255,255,0.1)",borderRadius:16,padding:2,marginBottom:14}}>
      <div style={{background:"#16141B",borderRadius:14,padding:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <div><p style={{fontSize:14,fontWeight:700,color:"#F5F2EE"}}>{"\u{1F4F7}"} AI Food Scanner</p><p style={{fontSize:11,color:"#B4AEB8"}}>{!isPro?"1 free scan/week \u2022 Pro: unlimited":"Take a photo \u2014 AI calculates calories"}</p></div>
          {!isPro&&(checkFreeWeeklyAccess("foodscan").allowed?<span style={{fontSize:10,color:"#7BD88F",fontWeight:700,background:"#38ef7d15",padding:"3px 8px",borderRadius:6}}>FREE</span>:<span style={{fontSize:10,color:"#8CC8FF",fontWeight:600,background:"#667eea20",padding:"3px 8px",borderRadius:6}}>PRO</span>)}
        </div>
        <button onClick={()=>{if(!tryFeatureAccess("foodscan","AI Food Scanner"))return;openCameraForScan("food")}} disabled={scanLoading} style={{display:"block",width:"100%",background:"#FF6B35",borderRadius:10,padding:"12px 16px",textAlign:"center",cursor:"pointer",border:"none"}}>
          <span style={{color:"#1B0D06",fontSize:13,fontWeight:700}}>{scanLoading?"Analyzing...":"\u{1F4F8} Scan Your Food"}</span>
        </button>
        {/* Hidden file input for browser fallback */}
        <input id="food-camera-input" type="file" accept="image/*" capture="environment" onChange={e=>{if(e.target.files[0])scanFood(e.target.files[0])}} style={{display:"none"}}/>
        {scanResult&&!scanResult.error&&<div style={{marginTop:12,background:"#211E27",borderRadius:12,padding:14,border:"1px solid #667eea30"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <div>
              <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE"}}>{scanResult.name}</p>
              <p style={{fontSize:11,color:"#B4AEB8"}}>{scanResult.portion} · P:{scanResult.protein}g C:{scanResult.carbs}g F:{scanResult.fat}g</p>
            </div>
            <span style={{fontSize:18,fontWeight:800,color:"#8CC8FF"}}>{scanResult.cal} kcal</span>
          </div>
          <button onClick={()=>{addFood({name:scanResult.name,cal:scanResult.cal,protein:scanResult.protein,carbs:scanResult.carbs,fat:scanResult.fat,region:"AI Scan"},foodMeal);setScanResult(null)}} style={{...BP,width:"100%",fontSize:13,padding:"10px"}}>{"\u2705"} Add to Food Log</button>
        </div>}
        {scanResult&&scanResult.error&&<p style={{fontSize:12,color:"#E94560",marginTop:8}}>{scanResult.error}</p>}
      </div>
    </div>

      </div>}
      {foodMode==="type"&&<div>
    {/* AI Food Calculator (text input) — Pro with 1 free/week */}
    <div style={{background:"rgba(255,255,255,0.1)",borderRadius:16,padding:2,marginBottom:14}}>
      <div style={{background:"#16141B",borderRadius:14,padding:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <div><p style={{fontSize:14,fontWeight:700,color:"#F5F2EE"}}>{"\u270F\uFE0F"} AI Food Calculator</p><p style={{fontSize:11,color:"#B4AEB8"}}>{!isPro?"1 free calc/week \u2022 Pro: unlimited":"Type food + quantity, AI gives calories"}</p></div>
          {!isPro&&(checkFreeWeeklyAccess("foodtext").allowed?<span style={{fontSize:10,color:"#7BD88F",fontWeight:700,background:"#38ef7d15",padding:"3px 8px",borderRadius:6}}>FREE</span>:<span style={{fontSize:10,color:"#7BD88F",fontWeight:600,background:"#38ef7d20",padding:"3px 8px",borderRadius:6}}>PRO</span>)}
        </div>
        <input value={textFoodName} onChange={e=>setTextFoodName(e.target.value)} placeholder="Food name (e.g. dal rice, biryani, chapati)" style={{width:"100%",background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"10px 12px",color:"#F5F2EE",fontSize:13,marginBottom:8}}/>
        <input value={textFoodQty} onChange={e=>setTextFoodQty(e.target.value)} placeholder="Quantity (e.g. 1 plate, 2 rotis, 100g)" style={{width:"100%",background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"10px 12px",color:"#F5F2EE",fontSize:13,marginBottom:10}}/>
        <button onClick={analyzeFoodText} disabled={textFoodLoading||!textFoodName.trim()} style={{display:"block",width:"100%",background:"#FF6B35",borderRadius:10,padding:"12px 16px",textAlign:"center",cursor:textFoodName.trim()?"pointer":"default",border:"none",opacity:textFoodName.trim()?1:.5}}>
          <span style={{color:"#1B0D06",fontSize:13,fontWeight:700}}>{textFoodLoading?"Calculating...":"\u{1F9E0} Calculate Calories"}</span>
        </button>
        {textFoodResult&&!textFoodResult.error&&<div style={{marginTop:12,background:"#211E27",borderRadius:12,padding:14,border:"1px solid #38ef7d30"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <div>
              <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE"}}>{textFoodResult.name}</p>
              <p style={{fontSize:11,color:"#B4AEB8"}}>{textFoodResult.portion} \u00B7 P:{textFoodResult.protein}g C:{textFoodResult.carbs}g F:{textFoodResult.fat}g</p>
            </div>
            <span style={{fontSize:18,fontWeight:800,color:"#7BD88F"}}>{textFoodResult.cal} kcal</span>
          </div>
          <button onClick={()=>{addFood({name:textFoodResult.name,cal:textFoodResult.cal,protein:textFoodResult.protein,carbs:textFoodResult.carbs,fat:textFoodResult.fat,region:"AI Calc"},foodMeal);setTextFoodResult(null);setTextFoodName("");setTextFoodQty("")}} style={{...BP,width:"100%",fontSize:13,padding:"10px"}}>{"\u2705"} Add to Food Log</button>
        </div>}
        {textFoodResult&&textFoodResult.error&&<p style={{fontSize:12,color:"#E94560",marginTop:8}}>{textFoodResult.error}</p>}
      </div>
    </div>

      </div>}
      {foodMode==="manual"&&<div>
    {/* Manual Food Entry */}
    <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:14,border:"1px solid rgba(255,255,255,0.06)"}}>
      <p style={{fontSize:14,fontWeight:700,color:"#F5F2EE",marginBottom:10}}>{"\u270D\uFE0F"} Add Food Manually</p>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:8}}>
        <input value={manualFood.name} onChange={e=>setManualFood(f=>({...f,name:e.target.value}))} placeholder="Food name" type="text" style={{...IS,fontSize:13,padding:"8px 10px"}} />
        <input value={manualFood.cuisine} onChange={e=>setManualFood(f=>({...f,cuisine:e.target.value}))} placeholder="Cuisine (optional)" type="text" style={{...IS,fontSize:13,padding:"8px 10px"}} />
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:8}}>
        <input value={manualFood.grams} onChange={e=>setManualFood(f=>({...f,grams:e.target.value}))} placeholder="Grams" type="text" inputMode="numeric" pattern="[0-9]*" style={{...IS,fontSize:13,padding:"8px 10px"}} />
        <input value={manualFood.cal} onChange={e=>setManualFood(f=>({...f,cal:e.target.value}))} placeholder="Calories (kcal)" type="text" inputMode="numeric" pattern="[0-9]*" style={{...IS,fontSize:13,padding:"8px 10px"}} />
      </div>
      <button onClick={()=>{if(manualFood.name&&manualFood.cal>0){addFood({name:`${manualFood.name}${manualFood.grams?` (${manualFood.grams}g)`:""}`,cal:Number(manualFood.cal),protein:0,carbs:0,fat:0,category:"snack",region:manualFood.cuisine||"Custom"},foodMeal);setManualFood({name:"",cuisine:"",grams:"",cal:""})}}} disabled={!manualFood.name||!manualFood.cal} style={{...BP,width:"100%",fontSize:13,padding:"10px",opacity:manualFood.name&&manualFood.cal?1:.4}}>Add to Log {"\u2795"}</button>
    </div>

      </div>}
    </div>
  </div>};

  // ── ACTIVITY TRACKER — Sensors Enabled ──
  // ── ACTIVITY — v1.4.0 "living flame" redesign + phone step counting + locked-screen runs ──
  const Activity=()=>{
    const sl=u.sleepLog||[];
    const nativeHC=hasHC();
    const nativeBg=hasBgRun();
    const oldNative=!!window.ReactNativeWebView&&!nativeHC;
    const totalSteps=(u.steps||0)+liveSteps;
    const goal=u.stepsGoal||10000;
    const SURF={background:"#16141B",border:"1px solid rgba(255,255,255,0.08)"};
    const glow=(rgb)=>({background:`radial-gradient(circle at 85% 0%, rgba(${rgb},0.26), rgba(${rgb},0) 62%), #16141B`,border:"1px solid rgba(255,255,255,0.08)"});
    const TABS=[["walk","Walk","#FF6B35"],["run","Run","#FFB84D"],["sleep","Sleep","#8CC8FF"]];
    const lbl={fontSize:12,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8",textTransform:"uppercase"};
    const big={fontSize:56,lineHeight:"60px",fontWeight:800,letterSpacing:-2,color:"#F5F2EE"};
    const stat=(v,l)=><div style={{flex:1,textAlign:"center"}}><p style={{fontSize:18,fontWeight:700,color:"#F5F2EE"}}>{v}</p><p style={{fontSize:12,color:"#B4AEB8",marginTop:2}}>{l}</p></div>;
    const btn=(bg)=>({width:"100%",minHeight:52,border:"none",borderRadius:16,background:bg,color:"#1B0D06",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"});
    const ghost={width:"100%",minHeight:48,borderRadius:16,background:"transparent",border:"1px solid rgba(255,255,255,0.14)",color:"#F5F2EE",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"};
    const chip=(c)=>({minHeight:40,padding:"0 16px",borderRadius:20,background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",color:c,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"});
    const inp={flex:1,minWidth:0,minHeight:48,borderRadius:14,background:"#211E27",border:"1px solid rgba(255,255,255,0.1)",color:"#F5F2EE",fontSize:15,padding:"0 14px",outline:"none",fontFamily:"inherit"};
    const addBtn=(ok,c)=>({minWidth:88,minHeight:48,border:"none",borderRadius:14,background:ok?c:"#211E27",color:ok?"#1B0D06":"#8F8894",fontSize:14,fontWeight:700,cursor:ok?"pointer":"default",fontFamily:"inherit"});
    const dot=(c,anim)=><span aria-hidden="true" className={anim?"fs-anim":""} style={{display:"inline-block",width:8,height:8,borderRadius:4,background:c,marginRight:8,animation:anim?"ember 1.6s ease-in-out infinite":"none"}}/>;
    const R=64,CIRC=2*Math.PI*R,pct=Math.min(totalSteps/goal,1);
    const leave=()=>{if(pedoActive)stopPedometer();if(runActive&&!nativeBg)stopRun();setTab("home")};
    const icon=(id,c)=>id==="walk"?<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={{fill:"none",stroke:c,strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}><circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v3M8 12l2-4 4 1 2 3 2 1M10 8l-2 4"/></svg>:id==="run"?<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={{fill:"none",stroke:c,strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}><circle cx="15" cy="4" r="2"/><path d="M6 20l4-5 3 2 1 4M8 10l3-3 4 2 2 3h3M11 7l-1 5"/></svg>:<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={{fill:"none",stroke:c,strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>;

    return <div className="screen-wrap" style={{padding:"0 20px",position:"relative",zIndex:1}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16,minHeight:48}}>
        <button onClick={leave} aria-label="Back to home" style={{...SURF,width:44,height:44,borderRadius:22,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{fill:"none",stroke:"#F5F2EE",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        <h1 style={{fontSize:22,fontWeight:700,color:"#F5F2EE"}}>Activity</h1>
      </div>

      {/* Tabs */}
      <div role="tablist" style={{...SURF,display:"flex",gap:4,padding:4,borderRadius:18,marginBottom:16}}>
        {TABS.map(([id,label,c])=><button key={id} role="tab" aria-selected={at===id} onClick={()=>setAt(id)} style={{flex:1,minHeight:44,display:"flex",alignItems:"center",justifyContent:"center",gap:6,border:"none",borderRadius:14,background:at===id?c:"transparent",color:at===id?"#1B0D06":"#B4AEB8",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{icon(id,at===id?"#1B0D06":"#8F8894")}{label}</button>)}
      </div>

      {/* ── WALK ── */}
      {at==="walk"&&<div>
        <div style={{...glow("255,107,53"),borderRadius:24,padding:"22px 18px",marginBottom:12,textAlign:"center"}}>
          <p style={lbl}>Steps today</p>
          <div style={{position:"relative",width:160,height:160,margin:"12px auto 6px"}}>
            <svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label={`${totalSteps.toLocaleString()} of ${goal.toLocaleString()} steps`}>
              <circle cx="80" cy="80" r={R} style={{fill:"none",stroke:"rgba(255,255,255,0.1)",strokeWidth:12}}/>
              <circle cx="80" cy="80" r={R} transform="rotate(-90 80 80)" style={{fill:"none",stroke:"#FF6B35",strokeWidth:12,strokeLinecap:"round",strokeDasharray:`${Math.max(0.001,pct)*CIRC} ${CIRC}`,transition:"stroke-dasharray .6s ease"}}/>
            </svg>
            <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
              <span style={{fontSize:34,fontWeight:800,letterSpacing:-1,color:"#F5F2EE"}}>{totalSteps.toLocaleString()}</span>
              <span style={{fontSize:12,color:"#B4AEB8"}}>of {goal.toLocaleString()}</span>
            </div>
          </div>
          <div style={{display:"flex",marginTop:8}}>{stat((totalSteps*0.00075).toFixed(2)+" km","distance")}{stat(Math.round(totalSteps*0.04)+" kcal","burned")}{stat(Math.round(pct*100)+"%","of goal")}</div>
        </div>

        {/* Step source */}
        {nativeHC&&hc.granted&&<div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE",display:"flex",alignItems:"center"}}>{dot("#7BD88F",false)}Phone step counting is on</p>
          <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8",marginTop:6}}>Your phone counts every step all day, even when FitStreak is closed or the screen is locked. Phone total today: {(hc.steps||0).toLocaleString()} steps{(u.stepsManual||0)>0?` + ${(u.stepsManual||0).toLocaleString()} added by you`:""}.</p>
          {hc.sources>1&&<p style={{fontSize:12,lineHeight:"18px",color:"#8F8894",marginTop:6}}>{hc.sources} apps on your phone record steps. FitStreak uses the one with the most steps, so nothing is counted twice.</p>}
          {hc.recs&&(()=>{const on=u.stepFilter!==false;return <div style={{background:"#211E27",borderRadius:14,padding:12,marginTop:10}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
              <span style={{fontSize:14,fontWeight:700,color:"#F5F2EE"}}>Ignore small movements</span>
              <button role="switch" aria-checked={on} aria-label="Ignore small movements" onClick={()=>setStepFilter(!on)} style={{width:52,height:30,borderRadius:15,border:"none",background:on?"#7BD88F":"#3A3542",position:"relative",cursor:"pointer",flexShrink:0}}><span style={{position:"absolute",top:3,left:on?25:3,width:24,height:24,borderRadius:12,background:"#F5F2EE",transition:"left .2s"}}/></button>
            </div>
            <p style={{fontSize:12,lineHeight:"18px",color:"#B4AEB8",marginTop:6}}>{on?`Counting walking only: ${(hc.walk||0).toLocaleString()} steps. ${(hc.ignored||0).toLocaleString()} steps from moving around the room (short or very slow bursts) are left out.`:"Counting every step your phone recorded, including small moves around the room."}</p>
            {(hc.bouts||[]).length>0&&(()=>{const hrs=Array.from({length:24},(_,i)=>({h:i,v:0}));(hc.bouts||[]).forEach(b=>{if(on&&!b.ok)return;const hh=new Date(b.s).getHours();hrs[hh].v+=b.c});const nowH=new Date().getHours();const rows=hrs.slice(5,Math.max(nowH+1,12)).map(x=>({...x,v:x.v||null}));
              return <div style={{marginTop:12}}><p style={{fontSize:12,fontWeight:700,color:"#F5F2EE",marginBottom:8}}>Steps by hour</p>{barChart(rows,{key:"v",color:"#FF6B35",h:70,lab:(r,i)=>r.h%3===2||i===rows.length-1?(r.h%12===0?12:r.h%12)+(r.h<12?"a":"p"):""})}</div>})()}
            {(hc.bouts||[]).length>0&&<button onClick={()=>setStepDetail(x=>!x)} style={{background:"none",border:"none",color:"#8CC8FF",fontSize:12,fontWeight:700,cursor:"pointer",padding:"8px 0 0",fontFamily:"inherit"}}>{stepDetail?"Hide step details":"Show step details"}</button>}
            {stepDetail&&<div style={{marginTop:6,maxHeight:220,overflowY:"auto"}}>{[...(hc.bouts||[])].reverse().map((b,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12,padding:"5px 0",borderTop:i?"1px solid rgba(255,255,255,0.05)":"none",color:b.ok?"#F5F2EE":"#8F8894"}}>
              <span>{clockOf(new Date(b.s))+" \u2013 "+clockOf(new Date(b.e))}</span><span>{b.c.toLocaleString()} {b.ok?"walking":"ignored"}</span></div>)}</div>}
          </div>})()}
          <p role="status" aria-live="polite" style={{fontSize:12,color:"#8F8894",marginTop:6}}>{hcBusy?"Checking your phone...":hc.updatedAt?`Updated ${new Date(hc.updatedAt).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})} · refreshes every minute`:"Refreshes every minute"}</p>
          <div style={{display:"flex",gap:8,marginTop:12}}>
            <button onClick={refreshHC} disabled={hcBusy} style={{...ghost,minHeight:44,opacity:hcBusy?0.6:1}}>{hcBusy?"Refreshing...":"Refresh now"}</button>
            <button onClick={()=>nativeSend({type:"hcOpenSettings"})} style={{...ghost,minHeight:44}}>Permissions</button>
          </div>
        </div>}
        {nativeHC&&!hc.granted&&<div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE"}}>Count steps all day, even when locked</p>
          <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8",margin:"6px 0 12px"}}>{hc.checked&&!hc.available?"Your phone needs the free Health Connect app from Google. Tap below to install it, then come back here.":"FitStreak reads your step count from Health Connect, Android's built-in step counter. You only need to allow it once."}</p>
          <button onClick={connectHC} style={btn("#FF6B35")}>{hc.checked&&!hc.available?"Install Health Connect":"Turn on phone step counting"}</button>
        </div>}

        {/* In-app counter: only when phone counting is not on */}
        {!(nativeHC&&hc.granted)&&<div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          {pedoActive?<>
            <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE",display:"flex",alignItems:"center"}}>{dot("#FF6B35",true)}Counting: {liveSteps} new steps</p>
            <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8",margin:"6px 0 12px"}}>Keep FitStreak open while you walk. Steps appear after about 6 steady steps.</p>
            <button onClick={stopPedometer} style={ghost}>Stop and save {liveSteps} steps</button>
          </>:<>
            <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE"}}>Count with this screen open</p>
            <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8",margin:"6px 0 12px"}}>{oldNative?"Works while FitStreak stays open. Update FitStreak from the Play Store to count steps with the screen locked.":"Works while FitStreak stays open on your screen."}</p>
            <button onClick={startPedometer} style={nativeHC?ghost:btn("#FF6B35")}>Start step counter</button>
          </>}
        </div>}

        {/* Manual add */}
        <div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          <p style={{fontSize:14,fontWeight:600,color:"#F5F2EE",marginBottom:10}}>Add steps yourself</p>
          <div style={{display:"flex",gap:8,marginBottom:10}}>
            <input type="text" inputMode="numeric" pattern="[0-9]*" aria-label="Steps to add" value={si} onChange={e=>setSi(e.target.value)} placeholder="Steps" style={inp}/>
            <button onClick={()=>{if(si>0){logAct("walk",si);setSi("")}}} disabled={!si||si<=0} style={addBtn(si>0,"#FF6B35")}>Add</button>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{[1e3,2e3,5e3,8e3,1e4].map(v=><button key={v} onClick={()=>logAct("walk",v)} style={chip("#FF6B35")}>+{v.toLocaleString()}</button>)}</div>
        </div>
      </div>}

      {/* ── RUN ── */}
      {at==="run"&&<div>
        <div style={{...glow("255,184,77"),borderRadius:24,padding:"22px 18px",marginBottom:12,textAlign:"center"}}>
          {runActive?<>
            <p style={{...lbl,display:"flex",alignItems:"center",justifyContent:"center",color:"#FFB84D"}}>{dot("#FFB84D",true)}Run in progress</p>
            <div style={{...big,marginTop:10}}>{runDist.toFixed(2)}</div>
            <p style={{fontSize:14,color:"#B4AEB8"}}>km</p>
            <div style={{display:"flex",marginTop:14}}>{stat(fmtTime(runTime),"time")}{stat(runDist>=0.1?(runTime/60/runDist).toFixed(1):"--","min per km")}{stat(Math.round(runDist*62),"kcal")}</div>
            <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8",marginTop:14}}>{nativeBg?"You can lock your phone. Distance keeps counting.":"Keep FitStreak open and the screen on."}</p>
          </>:<>
            <p style={lbl}>Run distance today</p>
            <div style={{...big,marginTop:10}}>{(u.runKm||0).toFixed(2)}</div>
            <p style={{fontSize:14,color:"#B4AEB8"}}>km</p>
          </>}
        </div>
        {locDisc&&<div role="dialog" aria-modal="true" aria-labelledby="fs-locdisc-t" style={{position:"fixed",inset:0,zIndex:200,background:"rgba(0,0,0,0.72)",display:"flex",alignItems:"flex-end",justifyContent:"center",padding:16}}>
          <div style={{width:"100%",maxWidth:420,background:"#16141B",border:"1px solid rgba(255,255,255,0.1)",borderRadius:24,padding:"22px 20px 18px"}}>
            <div aria-hidden="true" style={{width:48,height:48,borderRadius:24,background:"rgba(255,184,77,0.16)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:14}}>
              <svg viewBox="0 0 24 24" width="24" height="24" style={{fill:"none",stroke:"#FFB84D",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
            </div>
            <h2 id="fs-locdisc-t" style={{fontSize:20,fontWeight:700,color:"#F5F2EE",marginBottom:10}}>Track runs with your screen locked</h2>
            <p style={{fontSize:14,lineHeight:"21px",color:"#F5F2EE",marginBottom:10}}>FitStreak collects location data to measure your run distance, even when the app is closed or not in use, while a run you started is in progress.</p>
            <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8",marginBottom:10}}>A notification shows the whole time. Tracking stops when you tap "Finish run". Your route stays on your phone; only the distance and time are saved.</p>
            <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8",marginBottom:18}}>On the next screens, allow location and then choose "Allow all the time".</p>
            <button onClick={acceptLocDisc} style={btn("#FFB84D")}>Continue</button>
            <button onClick={()=>setLocDisc(false)} style={{...ghost,marginTop:8,border:"none"}}>No thanks</button>
          </div>
        </div>}
        <div style={{marginBottom:12}}>
          {runStarting?<button disabled style={{...btn("#211E27"),color:"#B4AEB8"}}>Starting GPS...</button>
          :!runActive?<button onClick={startRun} style={btn("#FFB84D")}>Start run with GPS</button>
          :<button onClick={stopRun} style={btn("#FF6B35")}>Finish run and save</button>}
          {!runActive&&!runStarting&&<p style={{fontSize:12,lineHeight:"18px",color:"#8F8894",marginTop:8,textAlign:"center"}}>{nativeBg?"When your phone asks, choose \"Allow all the time\" for location so the run keeps counting with the screen locked.":oldNative?"Update FitStreak from the Play Store to track runs with the screen locked.":"Go outside for a good GPS signal."}</p>}
        </div>
        <div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          <p style={{fontSize:14,fontWeight:600,color:"#F5F2EE",marginBottom:10}}>Add a run yourself</p>
          <div style={{display:"flex",gap:8,marginBottom:10}}>
            <input type="text" inputMode="decimal" pattern="[0-9.]*" aria-label="Kilometres to add" value={rni} onChange={e=>setRni(e.target.value)} placeholder="km" style={inp}/>
            <button onClick={()=>{if(rni>0){logAct("run",rni);setRni("")}}} disabled={!rni||rni<=0} style={addBtn(rni>0,"#FFB84D")}>Add</button>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{[1,2,3,5,10].map(v=><button key={v} onClick={()=>logAct("run",v)} style={chip("#FFB84D")}>+{v} km</button>)}</div>
        </div>
      </div>}

      {/* ── SLEEP — v1.6.0: Good night / Good morning check-ins, nights timeline, sleep debt, bedtime rhythm ── */}
      {at==="sleep"&&(()=>{const ss=sleepStats(u);const ck=u.checkins||{};const hr=new Date().getHours();const night=hr>=18||hr<4;const tapped=bedTappedTonight();
        const nights=sl.filter(s=>s&&s.bed&&s.wake).slice(0,7).reverse();
        const pos=d=>{const x=new Date(d);let m=x.getHours()*60+x.getMinutes();if(m<720)m+=1440;return Math.max(0,Math.min(1,(m-1200)/900))}; // 20:00 → 11:00
        return <div>
        <div style={{...glow("140,200,255"),borderRadius:24,padding:"22px 18px",marginBottom:12,textAlign:"center"}}>
          <p style={lbl}>Last night</p>
          <div style={{...big,marginTop:10}}>{u.sleepHours?fmtDur(u.sleepHours):"--"}</div>
          <p style={{fontSize:13,fontWeight:600,color:(u.sleepHours||0)>=ss.goal?"#8CC8FF":"#B4AEB8",marginTop:10}}>{!u.sleepHours?"Not logged yet today":(u.sleepHours||0)>=ss.goal?"Goal met. Well rested.":(ss.goal-(u.sleepHours||0)).toFixed(1)+" h below your "+ss.goal+" h goal"}</p>
          <div style={{display:"flex",gap:8,marginTop:16}}>
            {night&&<button onClick={tapped?undefined:goodNight} disabled={tapped} style={{...btn("#8CC8FF"),flex:1,opacity:tapped?.6:1}}>{tapped?"\u{1F319} Sleep started":"\u{1F319} Good night"}</button>}
            <button onClick={openSleepSheet} style={{...(night?ghost:btn("#8CC8FF")),flex:1}}>{"☀️ Log last night"}</button>
          </div>
        </div>
        {ss.nights>0&&<div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8,marginBottom:12}}>
          {[[fmtDur(ss.avg),"7-night average"],[ss.debt>0?ss.debt.toFixed(1)+" h":"0 h","Catch-up needed"],[ss.spread===null?"--":ss.spread<=30?"Steady":ss.spread<=60?"Fairly steady":"Varies","Bedtime rhythm"]].map(([v,l],k)=><div key={k} style={{...SURF,borderRadius:16,padding:"12px 8px",textAlign:"center"}}><p style={{fontSize:16,fontWeight:700,color:"#F5F2EE"}}>{v}</p><p style={{fontSize:11,color:"#B4AEB8",marginTop:2}}>{l}</p></div>)}
        </div>}
        {(()=>{const sc=sleepCoach(u);return <button onClick={()=>openInsight("sleep")} style={{...SURF,width:"100%",textAlign:"left",borderRadius:20,padding:16,marginBottom:12,cursor:"pointer",fontFamily:"inherit",background:"radial-gradient(circle at 90% 0%, rgba(140,200,255,0.16), rgba(140,200,255,0) 60%), #16141B"}}>
          <p style={{fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8"}}>{"\u{1F319} SLEEP COACH \u00B7 TONIGHT"}</p>
          <p style={{fontSize:16,fontWeight:700,color:"#F5F2EE",margin:"6px 0 2px"}}>Bed between {sc.from} and {sc.to}</p>
          <p style={{fontSize:13,lineHeight:"19px",color:"#B4AEB8"}}>{fmtDur(sc.need)} of sleep to wake around {sc.wakeLabel}.</p>
          <p style={{fontSize:12,fontWeight:700,color:"#8CC8FF",marginTop:8}}>{"Sleep score & what affects your sleep \u203A"}</p>
        </button>})()}
        {nights.length>0&&<div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          <p style={{fontSize:14,fontWeight:600,color:"#F5F2EE",marginBottom:10}}>Your nights</p>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#8F8894",marginLeft:40,marginBottom:4}}><span>8 PM</span><span>12 AM</span><span>4 AM</span><span>8 AM</span><span>11 AM</span></div>
          {nights.map((n,k)=>{const a=pos(n.bed),b=Math.max(a+0.02,pos(n.wake));return <div key={k} style={{display:"flex",alignItems:"center",gap:8,minHeight:28}}>
            <span style={{width:32,fontSize:11,color:"#8F8894"}}>{new Date(n.wake).toLocaleDateString([],{weekday:"short"})}</span>
            <div style={{flex:1,position:"relative",height:12,borderRadius:6,background:"rgba(255,255,255,0.05)"}}><div title={clockOf(new Date(n.bed))+" → "+clockOf(new Date(n.wake))} style={{position:"absolute",left:`${a*100}%`,width:`${(b-a)*100}%`,top:0,bottom:0,borderRadius:6,background:Number(n.value)>=ss.goal?"#8CC8FF":"#5A6B85"}}/></div>
            <span style={{width:44,fontSize:11,color:"#B4AEB8",textAlign:"right"}}>{Number(n.value).toFixed(1)}h</span>
          </div>})}
        </div>}
        <div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          <p style={{fontSize:14,fontWeight:600,color:"#F5F2EE",marginBottom:10}}>Or enter hours</p>
          <div style={{display:"flex",gap:8,marginBottom:10}}>
            <input type="text" inputMode="decimal" pattern="[0-9.]*" aria-label="Hours slept" value={sli} onChange={e=>setSli(e.target.value)} placeholder="Hours" style={inp}/>
            <button onClick={()=>{if(sli>0){logSleep(sli,null,null,null);setSli("")}}} disabled={!sli||sli<=0} style={addBtn(sli>0,"#8CC8FF")}>Log</button>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{[5,6,7,8,9].map(v=><button key={v} onClick={()=>logSleep(v,null,null,null)} style={chip("#8CC8FF")}>{v} h</button>)}</div>
        </div>
        {sl.length>0&&<div style={{...SURF,borderRadius:20,padding:16,marginBottom:12}}>
          <p style={{fontSize:14,fontWeight:600,color:"#F5F2EE",marginBottom:12}}>Last {Math.min(sl.length,7)} nights</p>
          <div style={{display:"flex",gap:8,alignItems:"flex-end",height:130}}>{sl.slice(0,7).reverse().map((s,i)=>{const hgt=Math.max(8,Math.min(Number(s.value)/12,1)*96);return <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end",gap:4,height:"100%"}}>
            <span style={{fontSize:11,color:"#B4AEB8"}}>{s.value}h</span>
            <div style={{width:"100%",maxWidth:28,height:hgt,borderRadius:8,background:Number(s.value)>=ss.goal?"#8CC8FF":"#3A3542"}}/>
            <span style={{fontSize:11,color:"#8F8894"}}>{new Date(s.date).toLocaleDateString([],{weekday:"short"})}</span>
          </div>})}</div>
        </div>}
        {!ck.sleep&&<button onClick={()=>setTab("stats")} style={{...SURF,width:"100%",borderRadius:16,padding:14,textAlign:"left",cursor:"pointer",marginBottom:12,fontFamily:"inherit"}}><p style={{fontSize:14,fontWeight:700,color:"#F5F2EE"}}>{"\u{1F514} Turn on sleep check-ins"}</p><p style={{fontSize:12,color:"#B4AEB8",marginTop:4,lineHeight:1.5}}>A Good night reminder at your bedtime and a one-tap Good morning. Profile {"→"} Reminders.</p></button>}
        <p style={{fontSize:11,color:"#8F8894",lineHeight:1.5,marginBottom:12}}>FitStreak counts time in bed from your taps and app use. It does not measure sleep stages.</p>
      </div>})()}

      {/* Recent */}
      {(u.activityLog||[]).filter(a=>a.type!=="workout").length>0&&<div style={{...SURF,borderRadius:20,padding:"8px 16px",marginTop:4,marginBottom:12}}>
        <p style={{fontSize:14,fontWeight:600,color:"#F5F2EE",padding:"8px 0"}}>Recent</p>
        {(u.activityLog||[]).filter(a=>a.type!=="workout").slice(0,8).map((a,i)=>{const c=a.type==="walk"?"#FF6B35":a.type==="run"?"#FFB84D":"#8CC8FF";return <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",minHeight:44,borderTop:"1px solid rgba(255,255,255,0.06)"}}>
          <div style={{display:"flex",gap:10,alignItems:"center"}}>{icon(a.type,c)}<span style={{fontSize:14,color:"#F5F2EE"}}>{a.type==="walk"?Number(a.value).toLocaleString()+" steps":a.type==="run"?a.value+" km":a.value+" h sleep"}</span></div>
          <span style={{fontSize:12,color:"#8F8894"}}>{new Date(a.date).toLocaleDateString([],{day:"numeric",month:"short"})}</span>
        </div>})}
      </div>}
      <div style={{height:12}}/>
    </div>};

  // ── PRO TAB — AI FEATURES HUB ──
  const Pro=()=>{
    // v1.6.1 Pro AI home: status hero, today's coach, ask-coach, weekly goal, tools. Sub-screens keep a Back button.
    const SURF={background:"#16141B",border:"1px solid rgba(255,255,255,0.08)"};
    const locked=!isPro;
    const open=(feat,view)=>{if(requirePro(feat))setProView(view)};
    const lbl={fontSize:12,fontWeight:700,letterSpacing:1.4,color:"#8F8894",textTransform:"uppercase"};
    const ring=(v,t,c,size,label,sub)=>{const R=size/2-7,C=2*Math.PI*R,pc=t>0?Math.min(v/t,1):0;return <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true"><circle cx={size/2} cy={size/2} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7"/><circle cx={size/2} cy={size/2} r={R} fill="none" stroke={c} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C*(1-pc)} transform={`rotate(-90 ${size/2} ${size/2})`}/><text x={size/2} y={size/2+6} textAnchor="middle" fill="#F5F2EE" fontSize="17" fontWeight="800" fontFamily="Outfit,sans-serif">{label}</text></svg>
      <span style={{fontSize:11,color:"#B4AEB8",textAlign:"center",lineHeight:1.3}}>{sub}</span></div>};
    const ICON={
      chat:<path d="M4 5h16v11H8l-4 4z"/>,week:<><path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19H2"/></>,day:<><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></>,
      food:<><path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/></>,form:<><circle cx="12" cy="5" r="2"/><path d="M12 7v6M8 10l4-2 4 2M9 21l3-8 3 8"/></>,
      body:<><path d="M6 4v16M18 4v16M6 9h12M6 15h12"/></>,goal:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,freeze:<><path d="M12 2v20M4 7l16 10M20 7L4 17"/></>,
    };
    const tile=(k,title,sub,c,onClick)=><button key={k} onClick={onClick} style={{...SURF,borderRadius:20,padding:14,textAlign:"left",cursor:"pointer",position:"relative",minHeight:118,fontFamily:"inherit"}}>
      <span style={{width:40,height:40,borderRadius:12,background:`${c}22`,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:10}}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={{fill:"none",stroke:c,strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}}>{ICON[k]}</svg></span>
      <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE",marginBottom:2}}>{title}</p>
      <p style={{fontSize:12,color:"#B4AEB8",lineHeight:1.4}}>{sub}</p>
      {locked&&k!=="freeze"&&<span aria-label="Pro" style={{position:"absolute",top:12,right:12,fontSize:10,fontWeight:800,letterSpacing:.5,color:"#FFB84D",background:"rgba(255,184,77,0.12)",padding:"3px 7px",borderRadius:8}}>PRO</span>}
    </button>;
    let coach=null;try{const{mission}=pickMission(u,missionTweak());coach=todayCoach(mission)}catch{coach=null}
    const g=weekGoal();const stepsK=v=>v>=1000?(v/1000).toFixed(v>=10000?0:1)+"k":String(v);
    const hi=coachLang==="hi";
    return <div className="screen-wrap" style={{padding:"0 16px",position:"relative",zIndex:1}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div><p style={{fontSize:13,color:"#B4AEB8"}}>{hi?"Aapka personal coach":"Your personal coach"}</p><h1 style={{fontSize:26,fontWeight:800,color:"#F5F2EE",letterSpacing:-.3}}>Pro AI {"✨"}</h1></div>
        </div>
        <span style={{fontSize:11,fontWeight:800,letterSpacing:.8,padding:"6px 10px",borderRadius:12,color:proStatus.tier==="expired"?"#B4AEB8":"#1B0D06",background:proStatus.tier==="paid"?"#7BD88F":proStatus.tier==="trial"?"#8CC8FF":"#211E27",border:"1px solid rgba(255,255,255,0.08)"}}>{proStatus.tier==="paid"?(proStatus.grandfathered?"FOUNDER":"PRO"):proStatus.tier==="trial"?"TRIAL":"FREE"}</span>
      </div>

      {proView==="home" && <div>
        {/* Status hero */}
        {proStatus.tier==="trial"&&<div style={{background:"radial-gradient(circle at 85% 0%, rgba(140,200,255,0.28), rgba(140,200,255,0) 62%), #16141B",border:"1px solid rgba(255,255,255,0.08)",borderRadius:24,padding:18,marginBottom:12}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            {ring(7-trialDaysLeft,7,"#8CC8FF",76,`${trialDaysLeft}d`,"left")}
            <div style={{flex:1,minWidth:0}}>
              <p style={{...lbl,color:"#8CC8FF"}}>{"\u{1F381} Free trial"}</p>
              <p style={{fontSize:17,fontWeight:800,color:"#F5F2EE",marginTop:4,lineHeight:1.3}}>{hi?"Saare AI features khule hain":"Every AI feature is unlocked"}</p>
              <p style={{fontSize:12,color:"#B4AEB8",marginTop:4,lineHeight:1.4}}>{hi?"Pasand aaya? Sirf ₹1.64/din mein Pro rakho.":"Enjoying it? Keep Pro for just ₹1.64/day."}</p>
            </div>
          </div>
          <button onClick={()=>{setPaywallFeature("Pro Plan");setShowPaywall(true)}} style={{width:"100%",minHeight:48,marginTop:14,border:"none",borderRadius:14,background:"#8CC8FF",color:"#0B0A0E",fontSize:15,fontWeight:800,cursor:"pointer",fontFamily:"inherit"}}>{"Keep Pro · ₹599/year"}</button>
        </div>}
        {proStatus.tier==="expired"&&<div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.3), rgba(255,107,53,0) 62%), #16141B",border:"1px solid rgba(255,255,255,0.08)",borderRadius:24,padding:18,marginBottom:12}}>
          <p style={{...lbl,color:"#FFB84D"}}>{"\u{1F451} FitStreak Pro"}</p>
          <p style={{fontSize:19,fontWeight:800,color:"#F5F2EE",marginTop:6,lineHeight:1.3}}>{hi?"Aapka coach jo aapko yaad rakhta hai":"A coach that knows your week and remembers you"}</p>
          <p style={{fontSize:12,color:"#B4AEB8",marginTop:6,lineHeight:1.5}}>{hi?"Daily coach note, weekly review, AI chat, unlimited food scan.":"Daily coach note, weekly review, AI chat, unlimited food scans."}</p>
          <button onClick={()=>{setPaywallFeature("Pro Plan");setShowPaywall(true)}} style={{width:"100%",minHeight:48,marginTop:14,border:"none",borderRadius:14,background:"#FF6B35",color:"#1B0D06",fontSize:15,fontWeight:800,cursor:"pointer",fontFamily:"inherit"}}>{"Get Pro · ₹1.64/day"}</button>
        </div>}
        {proStatus.tier==="paid"&&<div style={{background:"radial-gradient(circle at 85% 0%, rgba(123,216,143,0.24), rgba(123,216,143,0) 62%), #16141B",border:"1px solid rgba(255,255,255,0.08)",borderRadius:24,padding:16,marginBottom:12,display:"flex",alignItems:"center",gap:12}}>
          <span style={{fontSize:30}}>{"\u{1F451}"}</span><div><p style={{fontSize:16,fontWeight:800,color:"#F5F2EE"}}>{proStatus.grandfathered?"Founding Member":"Pro Member"}</p><p style={{fontSize:12,color:"#B4AEB8",marginTop:2}}>{proStatus.grandfathered?"Lifetime access – thank you for being early!":"Thank you for supporting FitStreak."}</p></div>
        </div>}

        {/* Today's coach */}
        {coach&&<div style={{...SURF,borderRadius:22,padding:16,marginBottom:12}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}><p style={lbl}>{hi?"Aaj ka coach note":"Today's coach note"}</p>{coach.ai&&<span style={{fontSize:10,fontWeight:800,color:"#8CC8FF",background:"rgba(140,200,255,0.12)",padding:"3px 7px",borderRadius:8}}>AI</span>}</div>
          <p style={{fontSize:17,fontWeight:800,color:"#F5F2EE",lineHeight:1.3}}>{coach.headline}</p>
          <p style={{fontSize:13,color:"#D9D4DC",lineHeight:1.55,marginTop:6}}>{coach.message}</p>
          {coach.micro&&<p style={{fontSize:12,color:"#FFB84D",marginTop:8,lineHeight:1.4}}>{"\u{1F4A1} "}{coach.micro}</p>}
        </div>}

        {/* Ask your coach */}
        <button onClick={()=>open("AI Coach","chat")} style={{width:"100%",display:"flex",alignItems:"center",gap:12,minHeight:60,padding:"10px 14px",marginBottom:8,borderRadius:18,background:"#211E27",border:"1px solid rgba(255,107,53,0.35)",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
          <span style={{width:38,height:38,borderRadius:12,background:"#FF6B35",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{fill:"none",stroke:"#1B0D06",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}>{ICON.chat}</svg></span>
          <span style={{flex:1,fontSize:15,color:"#B4AEB8"}}>{hi?"Coach se kuch bhi poochho…":"Ask your coach anything…"}</span>
          {locked&&<span style={{fontSize:10,fontWeight:800,color:"#FFB84D"}}>PRO</span>}
        </button>
        <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:6,marginBottom:14}}>
          {(hi?["Aaj ka workout plan","Workout ke baad kya khaun?","Sirf 10 minute hain","Neend kaise sudhaarun?"]:["Plan today's workout","Post-workout Indian food?","I only have 10 minutes","Help me sleep better"]).map(q=><button key={q} onClick={()=>{if(!requirePro("AI Coach"))return;setProView("chat");sendChatMessage(q)}} style={{flexShrink:0,minHeight:36,padding:"0 12px",borderRadius:18,background:"#16141B",border:"1px solid rgba(255,255,255,0.1)",color:"#F5F2EE",fontSize:12,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"inherit"}}>{q}</button>)}
        </div>

        {/* This week */}
        <div style={{...SURF,borderRadius:22,padding:16,marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><p style={lbl}>{hi?"Is hafte ka goal":"This week's goal"}</p><button onClick={()=>open("Weekly Review","weekly")} style={{background:"none",border:"none",color:"#8CC8FF",fontSize:13,fontWeight:700,cursor:"pointer",minHeight:36,fontFamily:"inherit"}}>{hi?"Review →":"Weekly review →"}</button></div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8}}>
            {ring(g.wk,g.wkT,"#FF6B35",72,`${g.wk}/${g.wkT}`,hi?"workouts":"workouts")}
            {ring(g.sw,g.swT,"#7BD88F",72,stepsK(g.sw),(hi?"/ ":"of ")+stepsK(g.swT)+" steps")}
            {ring(g.sd,7,"#FFB84D",72,`${g.sd}/7`,hi?"step-goal din":"step-goal days")}
          </div>
        </div>

        {/* Tools */}
        <p style={{...lbl,marginBottom:10}}>{hi?"AI tools":"AI tools"}</p>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:18}}>
          {tile("week","Weekly Review",hi?"Jeet + agla challenge":"Wins + your next challenge","#7BD88F",()=>open("Weekly Review","weekly"))}
          {tile("day","Daily Report",hi?"Aaj ka AI analysis":"AI look at your day","#FF6B35",()=>open("Daily Report","daily"))}
          {tile("food","AI Food Scan",hi?"Photo se calories":"Calories from a photo","#F5A3C7",()=>{setFoodMode("scan");setTab("food")})}
          {tile("form","AI Form Check",hi?"Workout ke dauraan":"During any workout","#8CC8FF",()=>notify(hi?"Koi bhi workout shuru karo aur exercise screen par \u201CSnap Peak Form Photo\u201D dabao. AI aapka form check karke tips dega.":"Start any workout and tap \u201CSnap Peak Form Photo\u201D on the exercise screen. AI checks your posture and gives you tips.",{title:"AI Form Check",icon:"\u{1F4F7}",action:{label:hi?"Workout chuno":"Choose a workout",run:()=>setTab("home")}}))}
          {tile("body","Body Stats",hi?"Weight aur naap":"Weight & measurements","#FFB84D",()=>open("Body Tracking","body"))}
          {tile("goal","Goal Tracker",hi?"Target set karo":"Set & reach a target","#E6E1E8",()=>open("Goal Tracker","goal"))}
          {tile("freeze","Streak Freeze",(u.freezeTokens||0)+" token"+((u.freezeTokens||0)===1?"":"s")+" saved","#8CC8FF",()=>notify("You have "+(u.freezeTokens||0)+" streak freeze token"+((u.freezeTokens||0)===1?"":"s")+". If you skip a day, a token is used automatically and your streak stays safe.",{title:"Streak Freeze",icon:"\u2744\uFE0F"}))}
        </div>
      </div>}

      {/* AI Coach Chat */}
      {proView==="chat" && <div>
        <button onClick={()=>setProView("home")} style={{...BB,marginBottom:14}}>{"\u2190"} Back</button>
        <div style={{background:"#16141B",borderRadius:14,padding:"8px 14px",marginBottom:10,border:"1px solid rgba(140,200,255,0.18)"}}>
          <button onClick={()=>setMemOpen(o=>!o)} aria-expanded={memOpen} style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",background:"none",border:"none",color:"#F5F2EE",fontSize:13,fontWeight:600,cursor:"pointer",minHeight:40,padding:0}}>
            <span>{"\u{1F9E0} What your coach remembers ("+(u.coachMemory||[]).length+")"}</span><span style={{color:"#8CC8FF",fontSize:12}}>{memOpen?"Hide":"Show"}</span>
          </button>
          {memOpen&&<div style={{marginTop:4,marginBottom:4}}>
            {(u.coachMemory||[]).length===0&&<p style={{fontSize:12,color:"#B4AEB8",lineHeight:1.5}}>{"Nothing yet. Tell your coach about your routine, food or limits (for example \"I work night shifts\" or \"my knee hurts on jumps\") and it will plan around them."}</p>}
            {(u.coachMemory||[]).map((mm,i)=><div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,padding:"4px 0",borderTop:i?"1px solid rgba(255,255,255,0.06)":"none"}}>
              <span style={{fontSize:12,color:"#D9D4DC",lineHeight:1.4}}>{mm}</span>
              <button onClick={()=>forgetMemory(i)} aria-label={"Forget: "+mm} style={{background:"none",border:"none",color:"#B4AEB8",fontSize:15,cursor:"pointer",minWidth:40,minHeight:40}}>{"\u2715"}</button>
            </div>)}
            <p style={{fontSize:10,color:"#8F8894",marginTop:6}}>{"Saved on your phone and in your backup. Tap \u2715 to forget."}</p>
          </div>}
        </div>
        <div style={{background:"#16141B",borderRadius:14,padding:14,minHeight:400,maxHeight:480,overflowY:"auto",marginBottom:14,border:"1px solid rgba(255,255,255,0.06)"}}>
          {chatMessages.length===0 && <div style={{textAlign:"center",padding:"40px 20px"}}>
            <div style={{fontSize:48,marginBottom:12}}>{"\u{1F4AC}"}</div>
            <p style={{fontSize:15,color:"#F5F2EE",fontWeight:600,marginBottom:8}}>Hi {u.name||"there"}! I'm your AI Coach.</p>
            <p style={{fontSize:13,color:"#B4AEB8",lineHeight:1.5}}>I can see your week: workouts, steps and sleep. Ask me anything, and tell me about your routine so I can plan around it.</p>
            <div style={{marginTop:16,display:"flex",flexDirection:"column",gap:6}}>
              {["Plan my workout for today","What should I eat after a workout? Indian food please","I only have 10 minutes today","How can I sleep better?"].map((q,i)=>
                <button key={i} onClick={()=>sendChatMessage(q)} style={{background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"8px 12px",color:"#B4AEB8",fontSize:12,cursor:"pointer",textAlign:"left"}}>{"\u{1F4A1}"} {q}</button>
              )}
            </div>
          </div>}
          {chatMessages.map((m,i)=><div key={i} style={{marginBottom:12,display:"flex",flexDirection:"column",alignItems:m.role==="user"?"flex-end":"flex-start"}}>
            <div style={{maxWidth:"85%",background:m.role==="user"?"#FF6B35":"#211E27",color:m.role==="user"?"#1B0D06":"#F5F2EE",borderRadius:14,padding:"10px 14px",fontSize:13,lineHeight:1.5,whiteSpace:"pre-wrap"}}>{m.content}</div>
            {Array.isArray(m.noted)&&m.noted.length>0&&<p style={{fontSize:11,color:"#8CC8FF",marginTop:4,maxWidth:"85%"}}>{"\u{1F9E0} Remembered: "}{m.noted.join(" \u00B7 ")}</p>}
          </div>)}
          {chatLoading && <div style={{display:"flex",justifyContent:"flex-start"}}>
            <div style={{background:"#211E27",borderRadius:14,padding:"10px 14px",fontSize:13,color:"#B4AEB8"}}>{"\u{1F914}"} Thinking...</div>
          </div>}
        </div>
        <div style={{display:"flex",gap:8}}>
          <input value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")sendChatMessage(chatInput)}} placeholder="Ask your AI coach..." type="text" style={{...IS,flex:1,fontSize:14}} />
          <button onClick={()=>sendChatMessage(chatInput)} disabled={!chatInput.trim()||chatLoading} style={{...BP,padding:"12px 18px",opacity:chatInput.trim()&&!chatLoading?1:.5}}>{"\u2192"}</button>
        </div>
        {chatMessages.length>0 && <button onClick={()=>{setChatMessages([]);try{localStorage.removeItem("fs-chat")}catch{}}} style={{marginTop:10,background:"none",border:"none",color:"#B4AEB8",fontSize:11,cursor:"pointer"}}>Clear chat history</button>}
      </div>}

      {/* Daily Report */}
      {proView==="daily" && <div>
        <button onClick={()=>setProView("home")} style={{...BB,marginBottom:14}}>{"\u2190"} Back</button>
        <h2 style={{fontSize:18,fontWeight:800,color:"#F5F2EE",marginBottom:6}}>{"\u{1F4CA}"} Daily Smart Report</h2>
        <p style={{fontSize:12,color:"#B4AEB8",marginBottom:14}}>AI analyzes your day and gives you actionable insights for tomorrow</p>
        {!dailyReport && <button onClick={()=>generateReport("daily")} disabled={reportLoading} style={{...BP,width:"100%",padding:"14px"}}>{reportLoading?"Generating report...":"Generate Today's Report \u{1F9E0}"}</button>}
        {dailyReport && dailyReport.error && <div style={{background:"#E9456015",border:"1px solid #E9456030",borderRadius:12,padding:14}}><p style={{color:"#E94560",fontSize:13}}>{dailyReport.error}</p><button onClick={()=>generateReport("daily")} style={{...BP,marginTop:10,width:"100%"}}>Try Again</button></div>}
        {dailyReport && !dailyReport.error && <div>
          <div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.28), rgba(255,107,53,0) 62%), #16141B",borderRadius:16,padding:18,marginBottom:14,border:"1px solid rgba(255,255,255,0.08)"}}>
            <p style={{fontSize:11,color:"#FF6B35",fontWeight:600,textTransform:"uppercase",letterSpacing:1.5,marginBottom:8}}>Your Day</p>
            <p style={{fontSize:14,color:"#F5F2EE",lineHeight:1.6,whiteSpace:"pre-wrap"}}>{dailyReport.summary}</p>
          </div>
          <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:10,border:"1px solid #38ef7d20"}}>
            <p style={{fontSize:13,fontWeight:700,color:"#7BD88F",marginBottom:8}}>{"\u2705"} What's Working</p>
            <p style={{fontSize:13,color:"#F5F2EE",lineHeight:1.6,whiteSpace:"pre-wrap"}}>{dailyReport.wins}</p>
          </div>
          <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:10,border:"1px solid #FF6B3520"}}>
            <p style={{fontSize:13,fontWeight:700,color:"#FF6B35",marginBottom:8}}>{"\u26A1"} Areas to Improve</p>
            <p style={{fontSize:13,color:"#F5F2EE",lineHeight:1.6,whiteSpace:"pre-wrap"}}>{dailyReport.improvements}</p>
          </div>
          <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:10,border:"1px solid #667eea20"}}>
            <p style={{fontSize:13,fontWeight:700,color:"#8CC8FF",marginBottom:8}}>{"\u{1F3AF}"} Tomorrow's Plan</p>
            <p style={{fontSize:13,color:"#F5F2EE",lineHeight:1.6,whiteSpace:"pre-wrap"}}>{dailyReport.tomorrow}</p>
          </div>
          <button onClick={()=>setDailyReport(null)} style={{...BS,width:"100%",marginTop:10}}>Generate New Report</button>
        </div>}
      </div>}

      {/* Weekly Review + personal challenge (v1.5.0) */}
      {proView==="weekly" && (()=>{const wr=u.weeklyReview&&u.weeklyReview.week===weekStartKey(new Date())?u.weeklyReview:null;const cpw=challengeProgress();const accepted=wr&&wr.challenge&&cpw&&cpw.c.text===wr.challenge.text;return <div>
        <button onClick={()=>setProView("home")} style={{...BB,marginBottom:14}}>{"←"} Back</button>
        <h2 style={{fontSize:18,fontWeight:800,color:"#F5F2EE",marginBottom:6}}>{"\u{1F4C8}"} Weekly Review</h2>
        <p style={{fontSize:12,color:"#B4AEB8",marginBottom:14,lineHeight:1.5}}>Your wins, one pattern worth knowing, and a personal challenge made for your next week.</p>
        {!wr && <button onClick={fetchWeekly} disabled={weeklyBusy} style={{...BP,width:"100%",padding:"14px"}}>{weeklyBusy?"Reviewing your week...":"Get my weekly review \u{1F4CA}"}</button>}
        {weeklyErr && <div style={{background:"#E9456015",border:"1px solid #E9456030",borderRadius:12,padding:14,marginTop:10}}><p style={{color:"#F5A3B0",fontSize:13}}>{weeklyErr}</p><button onClick={fetchWeekly} disabled={weeklyBusy} style={{...BP,marginTop:10,width:"100%"}}>Try Again</button></div>}
        {wr && <div>
          <div style={{background:"radial-gradient(circle at 85% 0%, rgba(123,216,143,0.22), rgba(123,216,143,0) 62%), #16141B",borderRadius:16,padding:18,marginBottom:12,border:"1px solid rgba(255,255,255,0.08)"}}>
            <p style={{fontSize:11,color:"#7BD88F",fontWeight:600,textTransform:"uppercase",letterSpacing:1.5,marginBottom:6}}>This week</p>
            <p style={{fontSize:18,fontWeight:800,color:"#F5F2EE",lineHeight:1.35}}>{wr.title}</p>
          </div>
          {Array.isArray(wr.wins)&&wr.wins.length>0&&<div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:10,border:"1px solid rgba(123,216,143,0.2)"}}>
            <p style={{fontSize:13,fontWeight:700,color:"#7BD88F",marginBottom:8}}>{"✅"} Your wins</p>
            {wr.wins.map((w,i)=><p key={i} style={{fontSize:13,color:"#F5F2EE",lineHeight:1.55,marginBottom:6}}>{"• "}{w}</p>)}
          </div>}
          {wr.pattern&&<div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:10,border:"1px solid rgba(140,200,255,0.2)"}}>
            <p style={{fontSize:13,fontWeight:700,color:"#8CC8FF",marginBottom:8}}>{"\u{1F50D}"} A pattern worth knowing</p>
            <p style={{fontSize:13,color:"#F5F2EE",lineHeight:1.55}}>{wr.pattern}</p>
          </div>}
          {Array.isArray(wr.nextWeek)&&wr.nextWeek.length>0&&<div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:10,border:"1px solid rgba(255,184,77,0.2)"}}>
            <p style={{fontSize:13,fontWeight:700,color:"#FFB84D",marginBottom:8}}>{"\u{1F3AF}"} Plan for next week</p>
            {wr.nextWeek.map((w,i)=><p key={i} style={{fontSize:13,color:"#F5F2EE",lineHeight:1.55,marginBottom:6}}>{(i+1)+". "}{w}</p>)}
          </div>}
          {wr.challenge&&<div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.24), rgba(255,107,53,0) 62%), #16141B",borderRadius:16,padding:16,marginBottom:10,border:"1px solid rgba(255,107,53,0.3)"}}>
            <p style={{fontSize:11,color:"#FF6B35",fontWeight:600,textTransform:"uppercase",letterSpacing:1.5,marginBottom:6}}>{"\u{1F3C6}"} Your personal challenge</p>
            <p style={{fontSize:15,fontWeight:700,color:"#F5F2EE",lineHeight:1.4,marginBottom:12}}>{wr.challenge.text}</p>
            {accepted
              ?<p style={{fontSize:13,color:"#7BD88F",fontWeight:600}}>{"Accepted ✓ Track it on your Home screen."}</p>
              :<button onClick={acceptChallenge} style={{...BP,width:"100%",padding:"12px"}}>{"Accept challenge (+50 XP when done)"}</button>}
          </div>}
          <button onClick={fetchWeekly} disabled={weeklyBusy} style={{...BS,width:"100%",marginTop:6}}>{weeklyBusy?"Reviewing your week...":"Refresh review"}</button>
        </div>}
      </div>})()}

      {/* Body Stats */}
      {proView==="body" && <div>
        <button onClick={()=>setProView("home")} style={{...BB,marginBottom:14}}>{"\u2190"} Back</button>
        <h2 style={{fontSize:18,fontWeight:800,color:"#F5F2EE",marginBottom:14}}>{"\u{1F4AA}"} Body Stats</h2>
        
        <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:14,border:"1px solid rgba(255,255,255,0.06)"}}>
          <p style={{fontSize:13,fontWeight:700,color:"#F5F2EE",marginBottom:10}}>{"\u2764\uFE0F"} Heart Rate</p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div>
              <p style={{fontSize:11,color:"#B4AEB8",marginBottom:4}}>Resting (BPM)</p>
              <input value={heartRate.resting} onChange={e=>setHeartRate(h=>({...h,resting:e.target.value}))} placeholder="60" type="text" inputMode="numeric" style={{...IS,fontSize:14,padding:"10px"}} />
            </div>
            <div>
              <p style={{fontSize:11,color:"#B4AEB8",marginBottom:4}}>Max during workout</p>
              <input value={heartRate.max} onChange={e=>setHeartRate(h=>({...h,max:e.target.value}))} placeholder="160" type="text" inputMode="numeric" style={{...IS,fontSize:14,padding:"10px"}} />
            </div>
          </div>
        </div>

        <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:14,border:"1px solid rgba(255,255,255,0.06)"}}>
          <p style={{fontSize:13,fontWeight:700,color:"#F5F2EE",marginBottom:10}}>{"\u{1F4CF}"} Body Measurements (cm)</p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[["chest","Chest"],["waist","Waist"],["hips","Hips"],["arms","Arms"],["thighs","Thighs"],["weight","Weight (kg)"]].map(([k,l])=>
              <div key={k}>
                <p style={{fontSize:11,color:"#B4AEB8",marginBottom:4}}>{l}</p>
                <input value={bodyMeasurements[k]||""} onChange={e=>saveMeasurements({...bodyMeasurements,[k]:e.target.value})} type="text" inputMode="decimal" style={{...IS,fontSize:14,padding:"10px"}} />
              </div>
            )}
          </div>
        </div>
        <p style={{fontSize:11,color:"#B4AEB8",textAlign:"center"}}>Update weekly to track muscle growth & progress</p>
      </div>}

      {/* Goal Tracker */}
      {proView==="goal" && <div>
        <button onClick={()=>setProView("home")} style={{...BB,marginBottom:14}}>{"\u2190"} Back</button>
        <h2 style={{fontSize:18,fontWeight:800,color:"#F5F2EE",marginBottom:14}}>{"\u{1F3AF}"} Goal Tracker</h2>
        
        {!goalTarget && <div style={{background:"#16141B",borderRadius:14,padding:14,border:"1px solid rgba(255,255,255,0.06)"}}>
          <p style={{fontSize:13,color:"#B4AEB8",marginBottom:14}}>What's your fitness goal?</p>
          {["Lose 5kg in 60 days","Gain 3kg muscle in 90 days","Run a 5K in 30 days","Do 50 push-ups in 30 days","Build daily workout habit"].map(g=>
            <button key={g} onClick={()=>saveGoal({title:g,startDate:new Date().toISOString(),progress:0})} style={{display:"block",width:"100%",background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"12px 14px",color:"#F5F2EE",fontSize:13,fontWeight:600,cursor:"pointer",marginBottom:8,textAlign:"left"}}>{"\u{1F3AF}"} {g}</button>
          )}
        </div>}
        
        {goalTarget && <div>
          <div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,184,77,0.24), rgba(255,184,77,0) 62%), #16141B",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:18,marginBottom:14}}>
            <p style={{fontSize:11,color:"#ffffffaa",fontWeight:600,textTransform:"uppercase",letterSpacing:1.5,marginBottom:6}}>Current Goal</p>
            <p style={{fontSize:18,fontWeight:800,color:"#F5F2EE",marginBottom:10}}>{goalTarget.title}</p>
            <div style={{background:"rgba(255,255,255,0.12)",borderRadius:8,height:8,overflow:"hidden"}}>
              <div style={{width:`${goalTarget.progress||0}%`,height:"100%",background:"#FFB84D",borderRadius:8}}/>
            </div>
            <p style={{fontSize:12,color:"#ffffffcc",marginTop:6}}>{goalTarget.progress||0}% complete · Started {new Date(goalTarget.startDate).toLocaleDateString()}</p>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <button onClick={()=>saveGoal({...goalTarget,progress:Math.min((goalTarget.progress||0)+10,100)})} style={{...BP,padding:"12px"}}>+10% Done</button>
            <button onClick={()=>{saveGoal(null);setProView("goal")}} style={{...BS,padding:"12px"}}>Change Goal</button>
          </div>
        </div>}
      </div>}
    </div>;
  };

  // ── PAYWALL MODAL ──
  const Paywall=()=>{
    if(!showPaywall)return null;
    return <div style={{position:"fixed",inset:0,background:"#000000dd",display:"flex",alignItems:"center",justifyContent:"center",zIndex:200,padding:16}}>
      <div style={{background:"#16141B",borderRadius:20,padding:24,maxWidth:380,width:"100%",border:"1px solid #FF6B3530",position:"relative"}}>
        <button onClick={()=>setShowPaywall(false)} style={{position:"absolute",top:12,right:12,background:"#211E27",border:"none",borderRadius:8,width:32,height:32,color:"#F5F2EE",fontSize:18,cursor:"pointer"}}>{"\u2715"}</button>
        <div style={{textAlign:"center",marginBottom:18}}>
          <div style={{fontSize:48,marginBottom:8}}>{"\u{1F451}"}</div>
          <h2 style={{fontSize:22,fontWeight:900,color:"#F5F2EE",marginBottom:4}}>Unlock {paywallFeature}</h2>
          <p style={{fontSize:13,color:"#B4AEB8"}}>Upgrade to FitStreak Pro</p>
        </div>
        
        <div style={{background:"#16141B",borderRadius:12,padding:14,marginBottom:14}}>
          <p style={{fontSize:12,color:"#B4AEB8",marginBottom:10,fontWeight:600}}>EVERYTHING IN PRO:</p>
          {["\u{1F4AC} AI Coach chat that remembers you","\u2728 Daily personal coach note","\u{1F4C8} Weekly Review + personal challenge","\u{1F3AF} Evening goal summary (workouts, steps)","\u{1F4F7} Unlimited AI food scan & calculator","\u{1F9CD} AI form check","\u{1F4AA} Body stats & goal tracker"].map((f,i)=>
            <p key={i} style={{fontSize:12,color:"#F5F2EE",marginBottom:6,display:"flex",alignItems:"center",gap:6}}><span style={{color:"#7BD88F"}}>{"\u2713"}</span> {f}</p>
          )}
        </div>

        {/* Pricing options */}
        <button onClick={()=>handlePayment("yearly")} style={{display:"block",width:"100%",background:"#FF6B35",border:"none",borderRadius:14,padding:"14px",cursor:"pointer",marginBottom:8,position:"relative"}}>
          <div style={{position:"absolute",top:-8,right:12,background:"#1B0D06",color:"#FFB84D",fontSize:10,fontWeight:800,padding:"3px 8px",borderRadius:8}}>BEST VALUE • 50% OFF</div>
          <p style={{fontSize:11,color:"#4A2412",fontWeight:600,marginBottom:2}}>ANNUAL PLAN</p>
          <p style={{fontSize:20,fontWeight:900,color:"#1B0D06"}}>{"\u20B9"}599<span style={{fontSize:13,fontWeight:600,color:"#4A2412"}}>/year</span></p>
          <p style={{fontSize:11,color:"#4A2412",marginTop:2}}>Just {"\u20B9"}1.64/day · Save {"\u20B9"}589</p>
        </button>
        <button onClick={()=>handlePayment("monthly")} style={{display:"block",width:"100%",background:"#211E27",border:"1px solid rgba(255,255,255,0.12)",borderRadius:14,padding:"14px",cursor:"pointer",marginBottom:10}}>
          <p style={{fontSize:11,color:"#B4AEB8",fontWeight:600,marginBottom:2}}>MONTHLY PLAN</p>
          <p style={{fontSize:18,fontWeight:800,color:"#F5F2EE"}}>{"\u20B9"}99<span style={{fontSize:13,fontWeight:600,color:"#B4AEB8"}}>/month</span></p>
        </button>
        
        <p style={{fontSize:10,color:"#B4AEB8",textAlign:"center",lineHeight:1.5}}>Secure payment via Razorpay · UPI · Cards · Wallets · Cancel anytime</p>
      </div>
    </div>;
  };

  // ── CHALLENGES ──
  // v1.6.0: no made-up leaderboard (Rule 13). You compete with last week's you.
  const Challenges=()=>{
    const wk0=weekStartKey(new Date());const lw=new Date(wk0+"T00:00:00");lw.setDate(lw.getDate()-7);const wkPrev=dayKey(lw);const today=dayKey(new Date());
    const wkOf=k=>(u.activityLog||[]).filter(a=>a&&a.type==="workout"&&a.date&&weekStartKey(a.date)===k).length;
    const stepsOf=k=>(u.dayStats||[]).filter(x=>x&&x.d&&weekStartKey(x.d+"T12:00:00")===k&&x.d!==today).reduce((a,x)=>a+(x.s||0),0)+(k===wk0?(u.steps||0):0);
    const minsOf=k=>(u.activityLog||[]).filter(a=>a&&a.type==="workout"&&a.date&&weekStartKey(a.date)===k).reduce((a,x)=>a+Number(x.value||0),0);
    const rows=[["Workouts",wkOf(wk0),wkOf(wkPrev),""],["Active minutes",minsOf(wk0),minsOf(wkPrev),""],["Steps",stepsOf(wk0),stepsOf(wkPrev),""]];
    const dow=(new Date().getDay()+6)%7+1;
    const cp=challengeProgress();
    return <div className="screen-wrap" style={{padding:"0 16px",position:"relative",zIndex:1}}>
    <h1 style={{fontSize:24,fontWeight:800,color:"#F5F2EE",marginBottom:4}}>Compete</h1><p style={{fontSize:13,color:"#B4AEB8",marginBottom:16}}>Beat your own last week & earn XP</p>
    <div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.28), rgba(255,107,53,0) 62%), #16141B",borderRadius:20,padding:18,marginBottom:14,border:"1px solid rgba(255,255,255,0.08)"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:12}}><h3 style={{fontSize:16,fontWeight:700,color:"#F5F2EE"}}>{"\u{1F3C6}"} You vs last week</h3><span style={{fontSize:12,color:"#B4AEB8"}}>Day {dow} of 7</span></div>
      {rows.map(([l,a,b])=>{const mx=Math.max(a,b,1);const ahead=a>=b;return <div key={l} style={{marginBottom:12}}>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:6}}><span style={{color:"#F5F2EE",fontWeight:600}}>{l}</span><span style={{color:ahead&&a>0?"#7BD88F":"#B4AEB8",fontWeight:600}}>{a>0&&ahead?(b>0?"Ahead! ":"")+"↑":b>a?(b-a).toLocaleString("en-IN")+" to match":""}</span></div>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{width:72,fontSize:11,color:"#B4AEB8"}}>This week</span><div style={{flex:1,height:10,borderRadius:5,background:"rgba(255,255,255,0.06)"}}><div style={{width:`${a/mx*100}%`,height:"100%",borderRadius:5,background:"#FF6B35"}}/></div><span style={{width:56,textAlign:"right",fontSize:12,fontWeight:700,color:"#F5F2EE"}}>{a.toLocaleString("en-IN")}</span></div>
        <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{width:72,fontSize:11,color:"#8F8894"}}>Last week</span><div style={{flex:1,height:10,borderRadius:5,background:"rgba(255,255,255,0.06)"}}><div style={{width:`${b/mx*100}%`,height:"100%",borderRadius:5,background:"#5A5560"}}/></div><span style={{width:56,textAlign:"right",fontSize:12,color:"#B4AEB8"}}>{b.toLocaleString("en-IN")}</span></div>
      </div>})}
      <p style={{fontSize:11,color:"#8F8894",lineHeight:1.5}}>Total XP {u.xp.toLocaleString("en-IN")} · best streak {u.longestStreak||0} days</p>
    </div>
    {cp&&cp.started&&<div style={{background:"#16141B",border:"1px solid rgba(255,184,77,0.3)",borderRadius:16,padding:14,marginBottom:14}}>
      <p style={{fontSize:12,fontWeight:700,letterSpacing:1,color:"#FFB84D",textTransform:"uppercase",marginBottom:4}}>Your weekly challenge</p>
      <p style={{fontSize:14,color:"#F5F2EE",fontWeight:600,lineHeight:1.4}}>{cp.c.text}</p>
      <p style={{fontSize:12,color:"#B4AEB8",marginTop:6}}>{cp.wks}/{cp.tw} workouts{cp.tsd?` · ${cp.sd}/${cp.tsd} step days`:""}{cp.done?" ✅":""}</p>
    </div>}
    <h3 style={{fontSize:15,fontWeight:700,color:"#F5F2EE",marginBottom:12}}>Challenges</h3>
    {CHALLENGES_DB.map(ch=>{const j=u.joinedChallenges.includes(ch.id);return <div key={ch.id} style={{background:"#16141B",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:14,marginBottom:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}><div style={{display:"flex",gap:10,alignItems:"center",flex:1,minWidth:0}}><span style={{fontSize:28}}>{ch.icon}</span><div style={{minWidth:0}}><p style={{fontSize:14,fontWeight:700,color:"#F5F2EE",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{ch.name}</p><p style={{fontSize:11,color:"#B4AEB8"}}>{ch.desc} · {ch.days} days · +{ch.xpReward} XP</p></div></div><button onClick={()=>{if(!j){setU(x=>{const nb=[...x.badges];if(!nb.includes("challenge_1"))nb.push("challenge_1");return{...x,joinedChallenges:[...x.joinedChallenges,ch.id],badges:nb}});axp(20)}}} style={{background:j?"rgba(255,255,255,0.08)":"#FF6B35",border:"none",borderRadius:10,padding:"0 14px",minHeight:40,color:j?"#B4AEB8":"#1B0D06",fontSize:12,fontWeight:700,cursor:j?"default":"pointer",flexShrink:0}}>{j?"Joined ✓":"Join"}</button></div>})}
  </div>};

  // ── PROFILE ──
  const Stats=()=>{const ub=BADGES_DB.filter(b=>u.badges.includes(b.id));const lb=BADGES_DB.filter(b=>!u.badges.includes(b.id));
  return <div className="screen-wrap" style={{padding:"0 16px",position:"relative",zIndex:1}}>
    <div style={{textAlign:"center",marginBottom:24}}><div style={{width:64,height:64,borderRadius:"50%",background:"#FF6B35",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 10px",fontSize:28,fontWeight:800,color:"#1B0D06"}}>{u.name[0]?.toUpperCase()}</div><h1 style={{fontSize:20,fontWeight:800,color:"#F5F2EE"}}>{u.name}</h1><p style={{fontSize:12,color:"#B4AEB8"}}>{u.goal} · {u.level}</p></div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:24}}>{[{l:"Workouts",v:u.workoutsCompleted,i:"\u{1F4AA}"},{l:"XP",v:u.xp.toLocaleString(),i:"\u26A1"},{l:"Streak",v:u.streak+"d",i:"\u{1F525}"},{l:"Minutes",v:u.totalMinutes,i:"\u23F1\uFE0F"},{l:"Badges",v:ub.length,i:"\u{1F3C5}"},{l:"Fit Age",v:u.fitnessAge||"?",i:"\u{1F9EC}"}].map((s,i)=><div key={i} style={{background:"#16141B",borderRadius:12,padding:12,textAlign:"center",border:"1px solid rgba(255,255,255,0.06)"}}><div style={{fontSize:22,marginBottom:4}}>{s.i}</div><p style={{fontSize:18,fontWeight:800,color:"#F5F2EE"}}>{s.v}</p><p style={{fontSize:10,color:"#B4AEB8"}}>{s.l}</p></div>)}</div>
    <h3 style={{fontSize:15,fontWeight:700,color:"#F5F2EE",marginBottom:12}}>{"\u{1F3C5}"} Badges ({ub.length}/{BADGES_DB.length})</h3>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:20}}>{ub.map(b=><div key={b.id} style={{background:"#16141B",borderRadius:12,padding:12,textAlign:"center",border:"1px solid #FF6B3530"}}><div style={{fontSize:26,marginBottom:2}}>{b.icon}</div><p style={{fontSize:10,fontWeight:700,color:"#F5F2EE"}}>{b.name}</p></div>)}{lb.map(b=><div key={b.id} style={{background:"#0B0A0E",borderRadius:12,padding:12,textAlign:"center",border:"1px solid rgba(255,255,255,0.06)",opacity:.35}}><div style={{fontSize:26,marginBottom:2,filter:"grayscale(1)"}}>{b.icon}</div><p style={{fontSize:10,fontWeight:700,color:"#B4AEB8"}}>{b.name}</p></div>)}</div>
    <div style={{background:"radial-gradient(circle at 85% 0%, rgba(140,200,255,0.22), rgba(140,200,255,0) 62%), #16141B",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:18,marginBottom:18}}><h3 style={{fontSize:15,fontWeight:800,color:"#F5F2EE",marginBottom:4}}>Train with friends {"\u2728"}</h3><p style={{fontSize:12,color:"#ffffffcc",marginBottom:10,lineHeight:1.5}}>Streaks are easier together. Send FitStreak to a friend and start a streak side by side.</p><button onClick={()=>{const url="https://play.google.com/store/apps/details?id=com.koushikdas.fitstreak";const text="I'm building a daily fitness streak on FitStreak. Join me! "+url;if(window.ReactNativeWebView){try{window.ReactNativeWebView.postMessage(JSON.stringify({type:"share",title:"FitStreak",text,url}));return}catch{}}if(navigator.share){navigator.share({title:"FitStreak",text,url}).catch(()=>{})}else{try{navigator.clipboard.writeText(text)}catch{};setPop({type:"copied"})}}} style={{width:"100%",minHeight:44,background:"#8CC8FF",border:"none",borderRadius:12,color:"#1B0D06",fontSize:14,fontWeight:700,cursor:"pointer"}}>{"\u{1F4E4} Share FitStreak"}</button></div>
    <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:14,border:"1px solid rgba(255,255,255,0.06)"}}>
      <p style={{fontSize:13,fontWeight:700,color:"#F5F2EE",marginBottom:10}}>{"\u{1F3C3}"} Your Favorite Sport</p>
      <p style={{fontSize:11,color:"#B4AEB8",marginBottom:10}}>Daily motivation based on your sport</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        {[["cricket","\u{1F3CF} Cricket"],["football","\u26BD Football"],["tennis","\u{1F3BE} Tennis"],["athletics","\u{1F3C3} Athletics"]].map(([id,label])=>
          <button key={id} onClick={()=>setU(x=>({...x,sport:id}))} style={{flex:"1 0 45%",background:u.sport===id?"#FF6B35":"#211E27",border:u.sport===id?"none":"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"10px 8px",color:u.sport===id?"#1B0D06":"#B4AEB8",fontSize:13,fontWeight:700,cursor:"pointer"}}>{label}</button>
        )}
      </div>
    </div>
    {cloudReady&&<div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:14,border:"1px solid #667eea30"}}>
      <p style={{fontSize:13,fontWeight:700,color:"#F5F2EE",marginBottom:6}}>{"\u2601\uFE0F"} Cloud Backup</p>
      <p style={{fontSize:11,color:"#B4AEB8",marginBottom:10,lineHeight:1.5}}>{cloudLast?"Last backup: "+new Date(cloudLast).toLocaleString():"Not backed up yet"}</p>
      <p style={{fontSize:10,color:"#B4AEB8",marginBottom:4,textTransform:"uppercase",letterSpacing:1}}>Your backup code</p>
      <div style={{background:"#211E27",borderRadius:10,padding:10,display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginBottom:6}}>
        <span style={{fontSize:11,fontWeight:700,color:"#F5F2EE",wordBreak:"break-all",fontFamily:"monospace"}}>{getDeviceId()||"-"}</span>
        <button onClick={copyBackupCode} style={{background:"#667eea30",border:"none",borderRadius:8,padding:"5px 12px",color:"#F5F2EE",fontSize:11,fontWeight:600,cursor:"pointer",flexShrink:0}}>Copy</button>
      </div>
      <p style={{fontSize:10,color:"#B4AEB8",lineHeight:1.5,marginBottom:10}}>Keep this code private (for example, WhatsApp it to yourself). If you change phone or reinstall, enter it below to get your progress back.</p>
      <button onClick={cloudBackupNow} disabled={cloudBusy} style={{width:"100%",background:"#211E27",border:"1px solid #667eea40",borderRadius:10,padding:10,color:"#8CC8FF",fontSize:12,fontWeight:700,cursor:"pointer",marginBottom:12}}>{cloudBusy?"Backing up...":"\u2601\uFE0F Back Up Now"}</button>
      <p style={{fontSize:11,fontWeight:700,color:"#F5F2EE",marginBottom:6}}>Restore from another phone</p>
      <input value={restoreCode} onChange={e=>setRestoreCode(e.target.value)} placeholder="Paste backup code" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} style={{...IS,fontSize:13,padding:"10px 12px",marginBottom:8}}/>
      <button onClick={cloudRestore} disabled={restoreLoading||!restoreCode.trim()} style={{width:"100%",background:restoreCode.trim()?"#FF6B35":"#211E27",border:"none",borderRadius:10,padding:10,color:restoreCode.trim()?"#1B0D06":"#8F8894",fontSize:12,fontWeight:700,cursor:"pointer",opacity:restoreCode.trim()?1:.5}}>{restoreLoading?"Restoring...":"Restore My Progress"}</button>
      <p style={{fontSize:10,color:"#B4AEB8",lineHeight:1.5,marginTop:8}}>Your progress is stored on our secure server in India. See our <span onClick={()=>openExternal(window.location.origin+"/privacy.html")} style={{color:"#8CC8FF",textDecoration:"underline",cursor:"pointer"}}>Privacy Policy</span>.</p>
    </div>}
    <div style={{background:"#16141B",borderRadius:14,padding:14,marginBottom:14,border:"1px solid rgba(255,255,255,0.06)"}}>
      <p style={{fontSize:13,fontWeight:700,color:"#F5F2EE",marginBottom:6}}>{"\u{1F514}"} Reminders & check-ins</p>
      <p style={{fontSize:11,color:"#B4AEB8",marginBottom:10,lineHeight:1.5}}>A workout reminder that learns your time and an evening summary of your day{isPro?" with your weekly goals":""}. Always encouraging, at most 2 a day (4 with check-ins on), never late at night except the bedtime check-in you set.</p>
      {(()=>{const cpr=u.coachPrefs||{};const learned=formatTime(reminderMinutes({workoutTimes:workoutTimesOf(u)}));let nx=null;try{nx=buildPlan(notifState(),new Date())[0]||null}catch{}
        const when=nx?(()=>{const d=new Date(nx.fireDate);const t0=new Date();t0.setHours(0,0,0,0);const dd=Math.round((new Date(d).setHours(0,0,0,0)-t0.getTime())/864e5);return(dd===0?"Today":dd===1?"Tomorrow":d.toLocaleDateString("en-IN",{weekday:"long"}))+", "+formatTime(d.getHours()*60+d.getMinutes())})():"";
        const chip=on=>({background:on?"#FF6B35":"#211E27",color:on?"#1B0D06":"#F5F2EE",border:"1px solid "+(on?"#FF6B35":"rgba(255,255,255,0.1)"),borderRadius:10,padding:"0 12px",minHeight:36,fontSize:12,fontWeight:700,cursor:"pointer"});
        return <div style={{marginBottom:10}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:8}}>
            <label htmlFor="fs-rtime" style={{fontSize:12,color:"#F5F2EE"}}>Reminder time</label>
            <select id="fs-rtime" value={cpr.time||"auto"} onChange={e=>setCoachPref("time",e.target.value)} style={{background:"#211E27",color:"#F5F2EE",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,padding:"0 10px",minHeight:36,fontSize:12}}>
              <option value="auto">{"Auto (now "+learned+")"}</option>
              {REM_TIMES.map(t=><option key={t} value={t}>{formatTime(parseInt(t.slice(0,2),10)*60+parseInt(t.slice(3),10))}</option>)}
            </select>
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:8}}>
            <span style={{fontSize:12,color:"#F5F2EE"}}>Coach language</span>
            <div style={{display:"flex",gap:6}}>{[["en","English"],["hi","Hinglish"]].map(([k,l])=><button key={k} onClick={()=>setCoachPref("lang",k)} aria-pressed={(cpr.lang||"en")===k} style={chip((cpr.lang||"en")===k)}>{l}</button>)}</div>
          </div>
          {isPro&&<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:8}}>
            <span style={{fontSize:12,color:"#F5F2EE"}}>Morning coach note (8 AM)</span>
            <button onClick={()=>setCoachPref("morning",cpr.morning===false)} aria-pressed={cpr.morning!==false} style={chip(cpr.morning!==false)}>{cpr.morning!==false?"On":"Off"}</button>
          </div>}
          {(()=>{const ck=u.checkins||{};const sel={background:"#211E27",color:"#F5F2EE",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,padding:"0 10px",minHeight:36,fontSize:12};const ct=checkinTimes({checkins:ck,mealTimes:u.mealTimes});
            return <div style={{borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:10,marginTop:4,marginBottom:8}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:4}}>
                <span style={{fontSize:12,color:"#F5F2EE"}}>{"\u{1F319} Sleep check-ins"}</span>
                <button onClick={()=>setCheckin("sleep",!ck.sleep)} aria-pressed={!!ck.sleep} style={chip(!!ck.sleep)}>{ck.sleep?"On":"Off"}</button>
              </div>
              <p style={{fontSize:10,color:"#8F8894",lineHeight:1.5,marginBottom:8}}>Good night reminder 15 min before bedtime, one-tap Good morning after you wake.</p>
              {ck.sleep&&<div style={{display:"flex",gap:8,marginBottom:8}}>
                <label style={{flex:1,fontSize:11,color:"#B4AEB8"}}>Bedtime<select value={ck.bed||"23:00"} onChange={e=>setCheckin("bed",e.target.value)} style={{...sel,width:"100%",marginTop:4}}>{BED_TIMES.map(t=><option key={t} value={t}>{hmLabel(t)}</option>)}</select></label>
                <label style={{flex:1,fontSize:11,color:"#B4AEB8"}}>Wake up<select value={ck.wake||"07:00"} onChange={e=>setCheckin("wake",e.target.value)} style={{...sel,width:"100%",marginTop:4}}>{WAKE_TIMES.map(t=><option key={t} value={t}>{hmLabel(t)}</option>)}</select></label>
              </div>}
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:4}}>
                <span style={{fontSize:12,color:"#F5F2EE"}}>{"\u{1F35B} Meal check-ins"}</span>
                <button onClick={()=>setCheckin("meals",!ck.meals)} aria-pressed={!!ck.meals} style={chip(!!ck.meals)}>{ck.meals?"On":"Off"}</button>
              </div>
              <p style={{fontSize:10,color:"#8F8894",lineHeight:1.5}}>{"A quick \u201Cwhat did you have?\u201D at breakfast ("+formatTime(ct.breakfast)+") and lunch ("+formatTime(ct.lunch)+"); dinner joins the evening summary. Times learn from when you log. Skipped once you've logged."}</p>
            </div>})()}
          {nx&&<div style={{background:"#211E27",borderRadius:10,padding:10}}>
            <p style={{fontSize:10,letterSpacing:1,color:"#B4AEB8",marginBottom:3}}>{"NEXT REMINDER · "}{when.toUpperCase()}</p>
            <p style={{fontSize:12,fontWeight:700,color:"#F5F2EE",marginBottom:2}}>{nx.title}</p>
            <p style={{fontSize:11,color:"#B4AEB8",lineHeight:1.45}}>{nx.body}</p>
          </div>}
        </div>})()}
      <button onClick={testNotification} style={{width:"100%",background:"#211E27",border:"1px solid #FF6B3540",borderRadius:10,padding:10,color:"#FF6B35",fontSize:12,fontWeight:700,cursor:"pointer",marginBottom:10}}>{"\u{1F514}"} Send Test Notification (5 sec)</button>
      <p style={{fontSize:10,color:"#B4AEB8",lineHeight:1.6,marginBottom:6}}><b style={{color:"#E94560"}}>If test fails on Realme/OPPO/OnePlus/Xiaomi/Vivo:</b></p>
      <p style={{fontSize:10,color:"#B4AEB8",lineHeight:1.6}}>Settings {"\u2192"} Apps {"\u2192"} FitStreak {"\u2192"} enable <b style={{color:"#F5F2EE"}}>Auto-launch / Auto-start</b>, set <b style={{color:"#F5F2EE"}}>Battery</b> to <b style={{color:"#F5F2EE"}}>"No restrictions"</b> or <b style={{color:"#F5F2EE"}}>"Unrestricted"</b>, and ensure <b style={{color:"#F5F2EE"}}>Notifications</b> are <b style={{color:"#F5F2EE"}}>Allowed</b>.</p>
    </div>
    <button onClick={()=>{ask("This deletes your streak, workouts, food, sleep and settings on this phone. It can't be undone.",{title:"Reset all data?",ok:"Reset",danger:true}).then(ok=>{if(ok){setU({...DU});setScr("onboarding");setOs(0)}})}} style={{width:"100%",background:"transparent",border:"1px solid #E9456030",borderRadius:12,padding:10,color:"#E94560",fontSize:12,cursor:"pointer"}}>Reset Account</button>
  </div>};

  // ── CHECK-IN SHEET (v1.6.0) ── bottom sheet for Good morning / Good night / meal questions
  // ── CHARTS (v1.7.1) ── bar + line charts for Trends, Home "Your week" and steps by hour. Inline styles only.
  const fmtK=v=>v>=10000?Math.round(v/1000)+"k":v>=1000?(Math.round(v/100)/10)+"k":String(Math.round(v));
  const barChart=(rows,o)=>{
    const{key,color,goal=0,max,fmt,h=120,showVals,mini,lab}=o;const n=rows.length;
    const vals=rows.map(r=>r[key]).filter(v=>v!==null&&v!==undefined);
    const mx=max||Math.max(goal*1.15,...vals.map(v=>v*1.1),1);
    const every=n>14?Math.ceil(n/6):1;const gap=n>14?2:mini?4:6;
    const label=(r,i)=>lab?lab(r,i):n<=7?(i===n-1?(mini?r.wd:"Today"):r.wd):(i%every===0&&n-1-i>=3)||i===n-1?(i===n-1?"Today":r.dl):"";
    return <div style={{position:"relative"}}>
      <div style={{position:"relative",display:"flex",alignItems:"flex-end",gap,height:h}}>
        {goal>0&&<div aria-hidden="true" style={{position:"absolute",left:0,right:0,bottom:Math.min(goal/mx,1)*h,borderTop:"1.5px dashed rgba(255,255,255,0.3)",zIndex:1,pointerEvents:"none"}}></div>}
        {rows.map((r,i)=>{const v=r[key];const none=v===null||v===undefined;const last=i===n-1;const hh=none?3:Math.max(3,Math.min(v/mx,1)*h);const hit=goal>0&&!none&&v>=goal;
          return <div key={i} style={{flex:1,minWidth:0,height:"100%",display:"flex",flexDirection:"column",justifyContent:"flex-end",alignItems:"center"}}>
            {showVals&&n<=7&&!none&&<span style={{fontSize:10,color:last?"#F5F2EE":"#B4AEB8",marginBottom:3,whiteSpace:"nowrap"}}>{fmt?fmt(v):v}</span>}
            <div style={{width:"100%",maxWidth:n>14?12:mini?16:28,height:hh,borderRadius:n>14?3:mini?5:8,background:none?"rgba(255,255,255,0.07)":color,opacity:none||last?1:hit?0.9:0.5,transition:"height .5s ease"}}/>
          </div>})}
      </div>
      <div style={{display:"flex",gap,marginTop:6}}>{rows.map((r,i)=><span key={i} style={{flex:1,minWidth:0,textAlign:"center",fontSize:10,color:i===n-1?"#F5F2EE":"#8F8894",fontWeight:i===n-1?700:500,whiteSpace:"nowrap",overflow:"visible",display:"flex",justifyContent:"center"}}>{label(r,i)}</span>)}</div>
    </div>;
  };
  const lineChart=(rows,o)=>{
    const{key,color,max=100,h=110}=o;const n=rows.length;const W=300;
    const y=v=>h-(Math.min(v,max)/max)*(h-10)-5;
    const pts=rows.map((r,i)=>r[key]===null||r[key]===undefined?null:[n===1?W/2:i/(n-1)*W,y(r[key])]);
    const segs=[];let sg=[];pts.forEach(p=>{if(p)sg.push(p);else if(sg.length){segs.push(sg);sg=[]}});if(sg.length)segs.push(sg);
    let d="",area="";segs.forEach(s=>{if(s.length===1){d+=`M${(s[0][0]-4).toFixed(1)} ${s[0][1].toFixed(1)} L${(s[0][0]+4).toFixed(1)} ${s[0][1].toFixed(1)} `;return}
      d+=s.map((p,j)=>(j?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ")+" ";
      area+=`M${s[0][0].toFixed(1)} ${h} `+s.map(p=>"L"+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ")+` L${s[s.length-1][0].toFixed(1)} ${h} Z `});
    const every=n>14?Math.ceil(n/6):1;const gid="lg-"+key;
    return <div>
      <svg viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" width="100%" height={h} aria-hidden="true" style={{display:"block"}}>
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.38"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
        {[25,50,75].map(g=><line key={g} x1="0" x2={W} y1={y(g)} y2={y(g)} stroke="rgba(255,255,255,0.07)" strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
        {area&&<path d={area} fill={`url(#${gid})`}/>}
        {d&&<path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>}
      </svg>
      <div style={{display:"flex",marginTop:6}}>{rows.map((r,i)=><span key={i} style={{flex:1,minWidth:0,textAlign:"center",fontSize:10,color:i===n-1?"#F5F2EE":"#8F8894",fontWeight:i===n-1?700:500,whiteSpace:"nowrap",display:"flex",justifyContent:"center"}}>{n<=7?(i===n-1?"Today":r.wd):(i%every===0&&n-1-i>=3)||i===n-1?(i===n-1?"Today":r.dl):""}</span>)}</div>
    </div>;
  };

  // ── DIALOG (v1.7.1) ── the in-app popup used by notify() / ask()
  const Dlg=()=>{
    if(!dlg)return null;
    let m=dlg.msg;let tone=dlg.tone||"info";
    if(/^✅/.test(m)){tone="ok";m=m.replace(/^✅\s*/,"")}else if(/^⚠/.test(m)){tone="warn";m=m.replace(/^⚠️?\s*/,"")}
    const T={ok:["#7BD88F","✓","Done"],warn:["#FFB84D","!","Please check"],error:["#F5A3C7","!","Something went wrong"],info:["#8CC8FF","i","FitStreak"]}[tone]||["#8CC8FF","i","FitStreak"];
    const title=dlg.title||(dlg.confirm?"Are you sure?":T[2]);
    const close=v=>{const d=dlg;setDlg(null);if(d&&d.res)d.res(v)};
    const b=(label,bg,fg,onClick,brd)=><button onClick={onClick} style={{flex:1,minHeight:48,borderRadius:16,border:brd||"none",background:bg,color:fg,fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{label}</button>;
    return <div role="dialog" aria-modal="true" aria-labelledby="fs-dlg-title" onClick={()=>close(dlg.confirm?false:true)} style={{position:"fixed",inset:0,zIndex:3000,background:"rgba(5,4,8,0.72)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,animation:"fadeIn .18s ease"}}>
      <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:360,background:"#16141B",border:"1px solid rgba(255,255,255,0.1)",borderRadius:24,padding:"26px 20px 18px",boxShadow:"0 24px 60px rgba(0,0,0,0.55)"}}>
        <div aria-hidden="true" style={{width:56,height:56,borderRadius:28,background:T[0]+"22",border:"1px solid "+T[0]+"55",color:T[0],display:"flex",alignItems:"center",justifyContent:"center",fontSize:dlg.icon?26:24,fontWeight:800,margin:"0 auto 14px"}}>{dlg.icon||T[1]}</div>
        <h2 id="fs-dlg-title" style={{fontSize:19,lineHeight:"24px",fontWeight:700,color:"#F5F2EE",textAlign:"center",marginBottom:8}}>{title}</h2>
        <p style={{fontSize:14,lineHeight:"21px",color:"#B4AEB8",textAlign:"center",whiteSpace:"pre-line",wordBreak:"break-word",marginBottom:22}}>{m}</p>
        {dlg.confirm?<div style={{display:"flex",gap:10}}>
          {b(dlg.cancel||"Cancel","#211E27","#F5F2EE",()=>close(false),"1px solid rgba(255,255,255,0.12)")}
          {b(dlg.ok||"OK",dlg.danger?"#E94560":"#FF6B35",dlg.danger?"#FFFFFF":"#1B0D06",()=>close(true))}
        </div>:dlg.action?<div style={{display:"flex",flexDirection:"column",gap:8}}>
          {b(dlg.action.label,"#FF6B35","#1B0D06",()=>{close(true);try{dlg.action.run()}catch{}})}
          {b("Not now","transparent","#B4AEB8",()=>close(false))}
        </div>:<div style={{display:"flex"}}>{b(dlg.ok||"Got it","#FF6B35","#1B0D06",()=>close(true))}</div>}
      </div>
    </div>;
  };

  // ── INSIGHTS (v1.7.0): Energy · Sleep · Effort details, sleep coach, habit journal, training status ──
  const Insight=()=>{
    const SURF={background:"#16141B",border:"1px solid rgba(255,255,255,0.08)"};
    const now=new Date();const tk=dayKey(now);const hi=coachLang==="hi";
    const en=todayEnergy();const ss=sleepScoreFor(u,tk);const dd=dayData(u,tk);const ef=effortOf(dd,u.stepsGoal);const efT=effortTarget(en&&!en.est?en.score:null);
    const hist=scoreHistory(u,7);const K=insight;
    const enC=en?energyColor(en.score):"#7BD88F";
    const TABS=[["energy","Energy",enC],["sleep","Sleep","#8CC8FF"],["effort","Effort","#FF6B35"],["trends","Trends","#F5F2EE"]];
    const lbl={fontSize:11,fontWeight:600,letterSpacing:1.5,color:"#B4AEB8",textTransform:"uppercase"};
    const card={...SURF,borderRadius:20,padding:16,marginBottom:12};
    const h2={fontSize:15,fontWeight:700,color:"#F5F2EE",marginBottom:8};
    const p13={fontSize:13,lineHeight:"19px",color:"#B4AEB8"};
    const btn=(bg,fg)=>({width:"100%",minHeight:48,border:"none",borderRadius:16,background:bg,color:fg||"#1B0D06",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",marginTop:12});
    const bigRing=(val,color,center,label,sub)=><div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"6px 0 4px"}}>
      <div style={{position:"relative",width:150,height:150}}>
        <svg viewBox="0 0 150 150" width="150" height="150" aria-hidden="true"><circle cx="75" cy="75" r="64" style={{fill:"none",stroke:"rgba(255,255,255,0.08)",strokeWidth:12}}/>{val!==null&&<circle cx="75" cy="75" r="64" transform="rotate(-90 75 75)" style={{fill:"none",stroke:color,strokeWidth:12,strokeLinecap:"round",strokeDasharray:`${Math.max(0.01,Math.min(val/100,1))*402} 402`,transition:"stroke-dasharray .6s ease"}}/>}</svg>
        <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
          <span style={{fontSize:44,lineHeight:"46px",fontWeight:800,letterSpacing:-1.5,color:val===null?"#8F8894":"#F5F2EE"}}>{center}</span>
          <span style={{fontSize:11,color:"#B4AEB8"}}>of 100</span>
        </div>
      </div>
      <p style={{fontSize:18,fontWeight:800,color:val===null?"#B4AEB8":color,marginTop:8}}>{label}</p>
      {sub&&<p style={{...p13,textAlign:"center",marginTop:2}}>{sub}</p>}
    </div>;
    const bars=(key,colorOf,max)=><div style={{display:"flex",gap:6,alignItems:"flex-end",height:112}}>{hist.map((h,i)=>{const v=h[key];const hh=v===null||v===undefined?6:Math.max(6,Math.min(v/max,1)*78);const c=v===null||v===undefined?"rgba(255,255,255,0.06)":colorOf(v);return <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end",gap:4,height:"100%"}}>
      <span style={{fontSize:10,color:"#B4AEB8"}}>{v===null||v===undefined?"":v}</span>
      <div style={{width:"100%",maxWidth:26,height:hh,borderRadius:7,background:c,opacity:i===6||v===null?1:0.75}}/>
      <span style={{fontSize:10,fontWeight:i===6?700:500,color:i===6?"#F5F2EE":"#8F8894"}}>{i===6?"Today":h.wd}</span></div>})}</div>;
    const why=(items)=>items.map((w,i)=><div key={i} style={{display:"flex",alignItems:"flex-start",gap:10,padding:"8px 0",borderTop:i?"1px solid rgba(255,255,255,0.06)":"none"}}>
      <span aria-hidden="true" style={{width:20,height:20,borderRadius:10,flexShrink:0,marginTop:1,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,background:w.g?"rgba(123,216,143,0.16)":"rgba(255,184,77,0.16)",color:w.g?"#7BD88F":"#FFB84D"}}>{w.g?"✓":"!"}</span>
      <span style={{fontSize:13,lineHeight:"19px",color:"#F5F2EE"}}>{w.t}</span></div>);
    const logBtn=<button onClick={openSleepSheet} style={btn("#8CC8FF")}>{"☀️ Log last night's sleep"}</button>;
    const{mission}=pickMission(u,missionTweak());

    let body=null;
    if(K==="energy"){
      const plan=!en?null:en.score>=75?"Great day for your full workout or a longer session.":en.score>=55?"A normal workout plus a walk fits well today.":en.score>=35?"Keep it light today: a short workout, some stretching or an easy walk.":"Rest and recharge: a 10-minute stretch, water and an early night.";
      body=<>
        <div style={card}>
          {bigRing(en?en.score:null,enC,en?(en.est?"~":"")+en.score:"--",en?energyLabel(en.score):"Not enough data yet",en?(en.est?"Estimate from your recent nights":"Your readiness for today"):"Energy needs at least one night of sleep")}
          {(!en||en.est||!ss)&&logBtn}
        </div>
        {en&&<div style={card}><p style={h2}>{"What's behind it"}</p>{why(en.why)}</div>}
        {en&&<div style={card}>
          <p style={lbl}>{"Today's plan"}</p>
          <p style={{fontSize:16,fontWeight:700,color:"#F5F2EE",margin:"6px 0 4px"}}>Aim for an effort of about {efT}</p>
          <p style={p13}>{plan} You're at {ef} now.</p>
          {mission&&!isDoneToday()&&<button onClick={()=>{setWa(mission);setEi(0);setTab("wo")}} style={btn("#FF6B35")}>{"Start "+mission.name+" · "+mission.duration+" min"}</button>}
        </div>}
        <div style={card}><p style={h2}>Last 7 days</p>{bars("energy",v=>energyColor(v),100)}</div>
        <p style={{fontSize:11,lineHeight:"16px",color:"#8F8894",margin:"0 4px 16px"}}>Energy is worked out on your phone from your sleep check-ins, how you felt, sleep to catch up and yesterday's steps and workouts. No watch needed. It's a guide, not a medical measurement.</p>
      </>;
    }
    if(K==="sleep"){
      const sc=sleepCoach(u,now);const ji=journalImpact(u);
      const jt=((u.journal||[]).find(j=>j&&j.d===tk)||{});const tags=jt.q?(jt.t||[]):[];
      const tagLabel=k=>{const a=JOURNAL_TAGS.find(t=>t[0]===k)||AUTO_TAGS.find(t=>t[0]===k);return a?(hi?a[2]:a[1]):k};
      body=<>
        <div style={card}>
          {bigRing(ss?ss.score:null,"#8CC8FF",ss?String(ss.score):"--",ss?sleepLabel(ss.score):"Not logged yet today",ss?fmtDur(ss.hours)+" · goal "+ss.goal+" h":"Log last night to see your score")}
          {ss&&<div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8,marginTop:12}}>
            {[[ss.dur+"/60","Duration"],[ss.rhythm+"/20","Bedtime rhythm"],[(ss.feel?({fresh:20,ok:14,tired:7}[ss.feel]):14)+"/20",ss.feel?"How you felt":"Feeling (not set)"]].map(([v,l],i)=><div key={i} style={{background:"#211E27",borderRadius:14,padding:"10px 6px",textAlign:"center"}}><p style={{fontSize:16,fontWeight:700,color:"#F5F2EE"}}>{v}</p><p style={{fontSize:11,color:"#B4AEB8",marginTop:2}}>{l}</p></div>)}
          </div>}
          {!ss&&logBtn}
        </div>
        <div style={{...card,background:"radial-gradient(circle at 90% 0%, rgba(140,200,255,0.16), rgba(140,200,255,0) 60%), #16141B"}}>
          <p style={lbl}>{"\u{1F319} Sleep coach · tonight"}</p>
          <p style={{fontSize:16,fontWeight:700,color:"#F5F2EE",margin:"6px 0 2px"}}>Aim for {fmtDur(sc.need)} of sleep</p>
          <p style={{fontSize:14,color:"#8CC8FF",fontWeight:700,marginBottom:8}}>Bed between {sc.from} and {sc.to}</p>
          <p style={p13}>To wake up around {sc.wakeLabel}{sc.wakeSrc==="set"?" (your wake-up time)":sc.wakeSrc==="log"?" (your usual wake-up)":""}. {sc.tip}</p>
          {sc.wakeSrc==="default"&&<button onClick={()=>setTab("stats")} style={{background:"none",border:"none",color:"#8CC8FF",fontSize:12,fontWeight:700,cursor:"pointer",padding:"8px 0 0",fontFamily:"inherit"}}>{"Set your wake-up time in Profile → Reminders ›"}</button>}
        </div>
        <div style={card}>
          <p style={h2}>What affects your sleep</p>
          {ji.items.length>0?ji.items.slice(0,5).map((it,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,padding:"10px 0",borderTop:i?"1px solid rgba(255,255,255,0.06)":"none"}}>
            <span style={{minWidth:0}}><span style={{display:"block",fontSize:14,fontWeight:600,color:"#F5F2EE"}}>{hi?it.labelHi:it.label}</span><span style={{fontSize:11,color:"#8F8894"}}>{it.withN} nights vs {it.withoutN} without{it.feelDiff!==null&&Math.abs(it.feelDiff)>=0.3?(it.feelDiff>0?" · woke fresher":" · woke more tired"):""}</span></span>
            <span style={{fontSize:15,fontWeight:800,color:it.diff>0?"#7BD88F":"#FFB84D",flexShrink:0}}>{(it.diff>0?"+":"−")+Math.abs(it.diff)+" min"}</span></div>)
          :<p style={p13}>{ji.needMore>0?`Tick what happened yesterday in the Good morning check-in for ${ji.needMore} more morning${ji.needMore===1?"":"s"}. FitStreak will then show which habits help your sleep and which cut it short.`:"No clear pattern yet. Keep ticking your days; patterns show up after a couple of weeks."}</p>}
          <p style={{...lbl,marginTop:14,marginBottom:8}}>Yesterday {tags.length?"· saved":""}</p>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{JOURNAL_TAGS.map(([k,l,lh,e])=>{const on=tags.includes(k);return <button key={k} onClick={()=>setJournalToday(on?tags.filter(x=>x!==k):[...tags,k])} aria-pressed={on} style={{minHeight:38,padding:"0 12px",borderRadius:19,background:on?"#8CC8FF":"#211E27",border:"1px solid "+(on?"#8CC8FF":"rgba(255,255,255,0.1)"),color:on?"#1B0D06":"#F5F2EE",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{e} {hi?lh:l}</button>})}</div>
          {(jt.a||[]).length>0&&<p style={{fontSize:11,color:"#8F8894",marginTop:8}}>Added by FitStreak: {(jt.a||[]).map(tagLabel).join(", ")}</p>}
          <p style={{fontSize:11,lineHeight:"16px",color:"#8F8894",marginTop:10}}>Patterns compare your own nights. They show what goes together, not proof of cause.</p>
        </div>
        <div style={card}><p style={h2}>Sleep score, last 7 days</p>{bars("sleep",()=>"#8CC8FF",100)}</div>
        <button onClick={()=>{setAt("sleep");setTab("activity")}} style={{...btn("#211E27","#F5F2EE"),border:"1px solid rgba(255,255,255,0.12)",marginTop:0,marginBottom:16}}>{"Open sleep log ›"}</button>
      </>;
    }
    if(K==="effort"){
      const ts=trainingStatus(u,now);const wmax=Math.max(1,...ts.weeks.map(w=>w.total));const G=u.stepsGoal||10000;
      body=<>
        <div style={card}>
          {bigRing(ef,"#FF6B35",String(ef),effortLabel(ef),`Aim for about ${efT} today${en&&!en.est?" (from your Energy)":""}`)}
          <div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8,marginTop:12}}>
            {[[(dd.steps||0).toLocaleString(),"steps of "+(G/1000)+"k"],[(dd.mins||0)+" min","workout"],[(dd.run||0).toFixed(1)+" km","run"]].map(([v,l],i)=><div key={i} style={{background:"#211E27",borderRadius:14,padding:"10px 6px",textAlign:"center"}}><p style={{fontSize:16,fontWeight:700,color:"#F5F2EE"}}>{v}</p><p style={{fontSize:11,color:"#B4AEB8",marginTop:2}}>{l}</p></div>)}
          </div>
        </div>
        <div style={card}>
          <p style={lbl}>Training status</p>
          <p style={{fontSize:20,fontWeight:800,color:ts.color,margin:"6px 0 4px"}}>{ts.label}</p>
          <p style={p13}>{ts.text}</p>
          <div style={{display:"flex",gap:10,alignItems:"flex-end",height:96,marginTop:14}}>{ts.weeks.map((w,i)=><div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end",gap:4,height:"100%"}}>
            <span style={{fontSize:10,color:"#B4AEB8"}}>{w.total}</span>
            <div style={{width:"100%",maxWidth:40,height:Math.max(6,w.total/wmax*60),borderRadius:8,background:i===3?ts.color:"rgba(255,255,255,0.16)"}}/>
            <span style={{fontSize:10,color:i===3?"#F5F2EE":"#8F8894",fontWeight:i===3?700:500}}>{w.label}</span></div>)}</div>
          <p style={{fontSize:11,color:"#8F8894",marginTop:8}}>Weekly total of your daily Effort (past 7 days vs your usual week).</p>
        </div>
        <div style={card}><p style={h2}>Effort, last 7 days</p>{bars("effort",()=>"#FF6B35",100)}</div>
        <p style={{fontSize:11,lineHeight:"16px",color:"#8F8894",margin:"0 4px 16px"}}>Effort adds up your steps, workout minutes (more when it felt hard) and runs. 25 is a light day, 55 a strong one.</p>
      </>;
    }

    if(K==="trends"){
      const n=trendRange;const H2=scoreHistory(u,n*2,now);const H=H2.slice(-n);const S=(k,partial)=>trendStats(scoreHistory(u,n*2+1,now),k,n,partial);
      const G=u.stepsGoal||10000;const sg=u.sleepGoal||8;const wg=u.waterGoal||8;const kg=kcalTarget(u);
      const sSt=S("steps",true),sHr=S("hours"),sEn=S("energy"),sEf=S("effort",true),sMn=S("mins",true),sWa=S("water",true),sKc=S("kcal",true),sSc=S("sleep");
      const goalDays=H.filter(h=>h.steps!==null&&h.steps>=G).length;const ts=trainingStatus(u,now);
      const pill=(st,upGood)=>st.change===null?null:<span style={{fontSize:12,fontWeight:700,padding:"5px 10px",borderRadius:12,whiteSpace:"nowrap",flexShrink:0,background:st.change===0?"rgba(255,255,255,0.08)":(st.change>0)===upGood?"rgba(123,216,143,0.14)":"rgba(255,184,77,0.14)",color:st.change===0?"#B4AEB8":(st.change>0)===upGood?"#7BD88F":"#FFB84D"}}>{(st.change>0?"\u2191 ":st.change<0?"\u2193 ":"")+Math.abs(st.change)+"% vs previous "+n+" days"}</span>;
      const tcard=(title,big,unit,st,upGood,chart,foot)=><div style={card}>
        <div style={{marginBottom:14}}>
          <p style={lbl}>{title}</p><p style={{fontSize:26,lineHeight:"30px",fontWeight:800,color:"#F5F2EE",marginTop:4}}>{big} <span style={{fontSize:12,fontWeight:600,color:"#B4AEB8"}}>{unit}</span></p>
          {st.change!==null&&<div style={{marginTop:8}}>{pill(st,upGood)}</div>}
        </div>
        {chart}
        {foot&&<div style={{display:"flex",flexWrap:"wrap",gap:"6px 16px",marginTop:12,paddingTop:10,borderTop:"1px solid rgba(255,255,255,0.06)"}}>{foot.map((f,i)=><span key={i} style={{fontSize:12,color:"#B4AEB8"}}>{f}</span>)}</div>}
      </div>;
      const avg=(st,f)=>st.avg===null?"--":f(st.avg);
      body=<>
        <div role="radiogroup" aria-label="Time range" style={{display:"flex",gap:8,marginBottom:12}}>{[[7,"7 days"],[30,"30 days"]].map(([v,l])=><button key={v} role="radio" aria-checked={n===v} onClick={()=>setTrendRange(v)} style={{minHeight:40,padding:"0 18px",borderRadius:20,border:"1px solid "+(n===v?"#F5F2EE":"rgba(255,255,255,0.12)"),background:n===v?"#F5F2EE":"transparent",color:n===v?"#0B0A0E":"#B4AEB8",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{l}</button>)}</div>
        {tcard("Steps",avg(sSt,v=>Math.round(v).toLocaleString()),"avg / day",sSt,true,barChart(H,{key:"steps",color:"#FF6B35",goal:G,fmt:fmtK,showVals:true}),["- - Goal "+fmtK(G),"Best day "+(sSt.best!==null?sSt.best.toLocaleString():"--"),"Goal reached "+goalDays+" of "+n+" days"])}
        {tcard("Sleep",avg(sHr,v=>fmtDur(v)),"avg / night",sHr,true,barChart(H,{key:"hours",color:"#8CC8FF",goal:sg,max:Math.max(sg*1.35,10),fmt:v=>(Math.round(v*10)/10)+"h",showVals:true}),["- - Goal "+sg+" h","Sleep score avg "+(sSc.avg!==null?Math.round(sSc.avg):"--"),sHr.days+" of "+n+" nights logged"])}
        {tcard("Energy",avg(sEn,v=>Math.round(v)),"avg score",sEn,true,lineChart(H,{key:"energy",color:"#7BD88F"}),["Charged days (75+): "+H.filter(h=>h.energy!==null&&h.energy>=75).length,sEn.days?"Best "+sEn.best:"Log sleep to see Energy"])}
        {tcard("Effort",avg(sEf,v=>Math.round(v)),"avg / day",sEf,true,barChart(H,{key:"effort",color:"#FFB84D",max:100,showVals:true}),["Training status: "+ts.label,"Strong days (55+): "+H.filter(h=>h.effort!==null&&h.effort>=55).length])}
        {tcard("Workouts",Math.round(sMn.total||0),"min total",sMn,true,barChart(H,{key:"mins",color:"#F5A3C7",showVals:true}),[H.filter(h=>h.mins>0).length+" active days","Avg "+(sMn.avg!==null?Math.round(sMn.avg):0)+" min / day"])}
        {tcard("Water",avg(sWa,v=>Math.round(v*10)/10),"glasses / day",sWa,true,barChart(H,{key:"water",color:"#5EC8E5",goal:wg,showVals:true}),["- - Goal "+wg+" glasses","Goal reached "+H.filter(h=>h.water!==null&&h.water>=wg).length+" of "+n+" days"])}
        {sKc.days>0&&tcard("Calories eaten",avg(sKc,v=>Math.round(v).toLocaleString()),"kcal / day",sKc,false,barChart(H,{key:"kcal",color:"#B48CFF",goal:kg,fmt:fmtK,showVals:true}),["- - Target "+kg.toLocaleString()+" kcal",sKc.days+" days logged"])}
        <p style={{fontSize:11,lineHeight:"16px",color:"#8F8894",margin:"0 4px 16px"}}>Charts use what you log in FitStreak and your phone's step count. Averages and changes leave out today until the day is over. Days with nothing logged show as a small grey mark.</p>
      </>;
    }

    return <div className="screen-wrap" style={{padding:"0 20px",position:"relative",zIndex:1}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16,minHeight:48}}>
        <button onClick={()=>setTab("home")} aria-label="Back to home" style={{...SURF,width:44,height:44,borderRadius:22,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{fill:"none",stroke:"#F5F2EE",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        <h1 style={{fontSize:22,fontWeight:700,color:"#F5F2EE"}}>{K==="trends"?"Your trends":"Today's scores"}</h1>
      </div>
      <div role="tablist" style={{...SURF,display:"flex",gap:4,padding:4,borderRadius:18,marginBottom:14}}>
        {TABS.map(([id,l,c])=><button key={id} role="tab" aria-selected={K===id} onClick={()=>setInsight(id)} style={{flex:1,minWidth:0,minHeight:44,border:"none",borderRadius:14,background:K===id?c:"transparent",color:K===id?"#1B0D06":"#B4AEB8",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{l}</button>)}
      </div>
      {body}
    </div>;
  };

  const Sheet=()=>{
    if(!sheet)return null;
    const hi=coachLang==="hi";const nm=String(u.name||"").trim().split(/\s+/)[0]||"";
    const wrap=(children,onClose)=><div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.72)",zIndex:120,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
      <div role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:430,maxHeight:"88vh",overflowY:"auto",background:"#16141B",borderTop:"1px solid rgba(255,255,255,0.1)",borderRadius:"24px 24px 0 0",padding:"10px 20px calc(20px + env(safe-area-inset-bottom))",animation:"fadeIn .25s ease-out"}}>
        <div style={{width:40,height:4,borderRadius:2,background:"rgba(255,255,255,0.18)",margin:"0 auto 14px"}}/>{children}
      </div></div>;
    const pill=(on,c)=>({minHeight:40,padding:"0 14px",borderRadius:20,background:on?(c||"#FF6B35"):"#211E27",border:"1px solid "+(on?(c||"#FF6B35"):"rgba(255,255,255,0.1)"),color:on?"#1B0D06":"#F5F2EE",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"});
    const primary=c=>({width:"100%",minHeight:52,border:"none",borderRadius:16,background:c||"#FF6B35",color:"#1B0D06",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"});
    const ghost={width:"100%",minHeight:44,border:"none",background:"transparent",color:"#B4AEB8",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit",marginTop:6};
    const ck=u.checkins||{};

    if(sheet.type==="bed")return wrap(<div style={{textAlign:"center"}}>
      <div style={{fontSize:44}}>{"\u{1F319}"}</div>
      <h2 style={{fontSize:22,fontWeight:800,color:"#F5F2EE",margin:"6px 0"}}>{hi?"Good night"+(nm?", "+nm:""):"Good night"+(nm?", "+nm:"")}</h2>
      <p style={{fontSize:14,color:"#B4AEB8",lineHeight:1.5,marginBottom:18}}>{hi?"Sone ja rahe ho? Tap karo. Subah hum poochhenge neend kaisi rahi.":"Going to sleep now? Tap below. In the morning we'll ask how you slept."}</p>
      <button onClick={goodNight} style={primary("#8CC8FF")}>{"\u{1F319} Good night"}</button>
      <button onClick={()=>dismissSheet("bed")} style={ghost}>{hi?"Abhi nahi":"Not yet"}</button>
    </div>,()=>dismissSheet("bed"));

    if(sheet.type==="wake"){
      const now=new Date();const g=sleepGuess(u,now);
      const bed=g.bed?new Date(g.bed.getTime()+sleepAdj.b*6e4):null;const wake=new Date(now.getTime()+sleepAdj.w*6e4);
      const hrs=bed?(wake-bed)/36e5:0;const valid=hrs>=1&&hrs<=14;
      const step=(k,d)=><button aria-label={(d<0?"15 minutes earlier":"15 minutes later")} onClick={()=>setSleepAdj(x=>({...x,[k]:x[k]+d}))} style={{width:40,height:40,borderRadius:20,border:"1px solid rgba(255,255,255,0.12)",background:"#211E27",color:"#F5F2EE",fontSize:18,cursor:"pointer"}}>{d<0?"\u2212":"+"}</button>;
      const row=(label,k,d)=><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,minHeight:52,borderTop:"1px solid rgba(255,255,255,0.06)"}}>
        <span style={{fontSize:13,color:"#B4AEB8",width:70}}>{label}</span>{step(k,-15)}<span style={{flex:1,textAlign:"center",fontSize:18,fontWeight:700,color:"#F5F2EE"}}>{clockOf(d)}</span>{step(k,15)}</div>;
      const feel=[["tired","\u{1F634}",hi?"Thaka":"Tired"],["ok","\u{1F610}",hi?"Theek":"Okay"],["fresh","\u{1F603}",hi?"Fresh":"Fresh"]];
      return wrap(<div>
        <div style={{textAlign:"center"}}><div style={{fontSize:40}}>{"\u2600\uFE0F"}</div>
          <h2 style={{fontSize:21,fontWeight:800,color:"#F5F2EE",margin:"4px 0"}}>{"Good morning"+(nm?", "+nm:"")}</h2>
          <p style={{fontSize:14,color:"#B4AEB8",lineHeight:1.5,marginBottom:12}}>{bed?(hi?"Lagta hai aap itna soye. Sahi hai?":"Looks like you slept about this long. Right?"):(hi?"Kal raat kitna soye?":"How long did you sleep last night?")}</p></div>
        {bed&&<div style={{background:"radial-gradient(circle at 85% 0%, rgba(140,200,255,0.22), rgba(140,200,255,0) 62%), #211E27",borderRadius:18,padding:"6px 14px 10px",marginBottom:12}}>
          <p style={{textAlign:"center",fontSize:34,fontWeight:800,color:valid?"#8CC8FF":"#B4AEB8",padding:"8px 0"}}>{valid?fmtDur(hrs):"--"}</p>
          {row(hi?"Soye":"Bedtime","b",bed)}{row(hi?"Uthe":"Woke up","w",wake)}
          <p style={{fontSize:11,color:"#8F8894",lineHeight:1.5,marginTop:6}}>{g.src==="tap"?(hi?"Aapke Good night tap se.":"From your Good night tap."):(hi?"Jab aapne raat ko FitStreak band kiya, uske hisaab se. Neeche time badal sakte ho.":"Guessed from when you last closed FitStreak last night. Adjust if needed.")} {hi?"Ye bistar ka time hai, neend ke stages nahi.":"This is time in bed, not sleep stages."}</p>
        </div>}
        {!bed&&<div style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center",marginBottom:12}}>{[5,6,7,8,9].map(v=><button key={v} onClick={()=>setSleepPick(v)} aria-pressed={sleepPick===v} style={pill(sleepPick===v,"#8CC8FF")}>{v} h</button>)}</div>}
        <p style={{fontSize:13,color:"#F5F2EE",fontWeight:600,marginBottom:8}}>{hi?"Kaisa feel ho raha hai?":"How do you feel?"}</p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8,marginBottom:14}}>{feel.map(([k,e,l])=><button key={k} onClick={()=>setSleepFeel(k)} aria-pressed={sleepFeel===k} style={{minHeight:56,borderRadius:14,background:sleepFeel===k?"#8CC8FF":"#211E27",border:"1px solid rgba(255,255,255,0.1)",color:sleepFeel===k?"#1B0D06":"#F5F2EE",cursor:"pointer",fontFamily:"inherit"}}><div style={{fontSize:20}}>{e}</div><div style={{fontSize:12,fontWeight:600}}>{l}</div></button>)}</div>
        {/* v1.7.0 habit journal: what happened yesterday (optional) */}
        <p style={{fontSize:13,color:"#F5F2EE",fontWeight:600,marginBottom:8}}>{hi?"Kal kya hua? (jo hua, tap karo)":"Yesterday (tap any that happened)"}</p>
        <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:6}}>{JOURNAL_TAGS.map(([k,l,lh,e])=><button key={k} onClick={()=>toggleJTag(k)} aria-pressed={jTags.includes(k)} style={{...pill(jTags.includes(k),"#8CC8FF"),minHeight:38,padding:"0 12px",fontSize:12}}>{e} {hi?lh:l}</button>)}</div>
        <p style={{fontSize:11,color:"#8F8894",lineHeight:1.5,marginBottom:14}}>{hi?"Isse FitStreak dikhayega kaunsi aadat aapki neend ko behtar banati hai.":"FitStreak uses this to show which habits help your sleep."}</p>
        {bed&&<button disabled={!valid} onClick={()=>{logSleep(hrs,bed,wake,sleepFeel,jTags,true);dismissSheet("wake")}} style={{...primary("#8CC8FF"),opacity:valid?1:.5}}>{hi?"Neend save karo":"Save sleep"}</button>}
        {!bed&&<button disabled={!sleepPick} onClick={()=>{logSleep(sleepPick,null,null,sleepFeel,jTags,true);dismissSheet("wake")}} style={{...primary("#8CC8FF"),opacity:sleepPick?1:.5}}>{sleepPick?(hi?sleepPick+" ghante save karo":"Save "+sleepPick+" h of sleep"):(hi?"Upar ghante chuno":"Pick your hours above")}</button>}
        {!ck.sleep&&<div style={{background:"#211E27",borderRadius:14,padding:12,marginTop:12}}>
          <p style={{fontSize:13,fontWeight:700,color:"#F5F2EE",marginBottom:4}}>{hi?"Naya: neend aur khane ke check-ins":"New: sleep & meal check-ins"}</p>
          <p style={{fontSize:12,color:"#B4AEB8",lineHeight:1.5,marginBottom:10}}>{hi?"Raat ko Good night aur subah ek tap. Khane ke time ek chhota sawaal. Din mein max 4 notifications.":"A Good night tap at bedtime, one tap in the morning, and a quick question at meal times. At most 4 notifications a day."}</p>
          <div style={{display:"flex",gap:8}}><button onClick={()=>{setCheckin("sleep",true);setCheckin("meals",true)}} style={pill(true)}>{hi?"Chalu karo":"Turn on"}</button><button onClick={()=>setCheckin("asked",true)} style={pill(false)}>{hi?"Baad mein":"Later"}</button></div>
          <p style={{fontSize:11,color:"#8F8894",marginTop:8}}>{hi?"Time Profile mein badlo.":"Change times in Profile \u2192 Reminders."}</p>
        </div>}
        <button onClick={()=>dismissSheet("wake")} style={ghost}>{hi?"Abhi nahi":"Not now"}</button>
      </div>,()=>dismissSheet("wake"));
    }

    if(sheet.type==="meal"){
      const m=sheet.meal||"lunch";const ml=(MEALS.find(x=>x[0]===m)||MEALS[1]);
      const usual=((u.mealHist||{})[m]||[]).slice(0,6);
      const res=sheetQuery.trim()?searchFoods(sheetQuery,null,6):{main:[],more:[]};
      const pick=f=>{addFood(f,m,sheetPortion,true);setPop({type:"food",f:{...f,cal:Math.round((Number(f.cal)||0)*sheetPortion),name:(sheetPortion===1?"":portionLabel(sheetPortion)+"\u00D7 ")+f.name}});dismissSheet(m)};
      const row=(f,i,src)=><button key={src+i} onClick={()=>pick(f)} style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,minHeight:52,padding:"8px 12px",marginBottom:6,borderRadius:14,background:"#211E27",border:"1px solid rgba(255,255,255,0.06)",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
        <span style={{minWidth:0}}><span style={{display:"block",fontSize:14,fontWeight:600,color:"#F5F2EE",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.name}</span><span style={{fontSize:11,color:"#8F8894"}}>{f.serving||f.region||""}</span></span>
        <span style={{fontSize:14,fontWeight:700,color:"#FF6B35",flexShrink:0}}>{Math.round((Number(f.cal)||0)*sheetPortion)} kcal</span></button>;
      return wrap(<div>
        <h2 style={{fontSize:21,fontWeight:800,color:"#F5F2EE",marginBottom:4}}>{ml[2]} {hi?(ml[1]+" mein kya khaya?"):("What did you have for "+ml[1].toLowerCase()+"?")}</h2>
        <p style={{fontSize:13,color:"#B4AEB8",marginBottom:12}}>{hi?"Ek tap se log. Portion pehle chuno.":"One tap logs it. Pick the portion first."}</p>
        <div style={{display:"flex",gap:8,marginBottom:14}}>{[0.5,1,1.5,2].map(q=><button key={q} onClick={()=>setSheetPortion(q)} aria-pressed={sheetPortion===q} style={pill(sheetPortion===q)}>{portionLabel(q)}{"\u00D7"}</button>)}</div>
        {usual.length>0&&<><p style={{fontSize:12,fontWeight:700,letterSpacing:1,color:"#8F8894",textTransform:"uppercase",marginBottom:8}}>{hi?"Aapka usual":"Your usual"}</p>{usual.map((f,i)=>row(f,i,"u"))}</>}
        <input value={sheetQuery} onChange={e=>setSheetQuery(e.target.value)} placeholder={hi?"Search: poha, dal, roti...":"Search: poha, dal, roti..."} aria-label="Search food" style={{...IS,fontSize:15,margin:"8px 0 10px"}}/>
        {res.main.map((f,i)=>row(f,i,"m"))}{res.more.map((f,i)=>row(f,i,"x"))}
        {sheetQuery.trim()&&!res.main.length&&!res.more.length&&<p style={{fontSize:13,color:"#B4AEB8",padding:"6px 0 10px"}}>{indb?(hi?"Nahi mila. Food tab mein AI se try karo.":"Not found. Try the AI calculator in the Food tab."):(hi?"Aur dishes load ho rahi hain...":"Loading more dishes...")}</p>}
        <button onClick={()=>{setFoodMeal(m);setTab("food");setSheet(null);setSheetQuery("")}} style={{...primary("#211E27"),color:"#F5F2EE",border:"1px solid rgba(255,255,255,0.12)",marginTop:6}}>{hi?"\u{1F4F7} Photo ya type karke":"\u{1F4F7} Scan or type it instead"}</button>
        <button onClick={()=>dismissSheet(m)} style={ghost}>{hi?"Abhi skip":"Skip for now"}</button>
      </div>,()=>dismissSheet(m));
    }
    return null;
  };

  // ── POPUP ──
  const Popup=()=>{if(!pop)return null;return <div onClick={()=>setPop(null)} style={{position:"fixed",inset:0,background:"#000000cc",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100,padding:24}}><div onClick={e=>e.stopPropagation()} style={{background:"#16141B",borderRadius:20,padding:28,textAlign:"center",maxWidth:340,width:"100%",border:"1px solid rgba(255,255,255,0.08)"}}>
    {pop.type==="complete"&&<><div style={{fontSize:56}}>{"\u{1F389}"}</div><h2 style={{fontSize:22,fontWeight:900,color:"#F5F2EE",margin:"10px 0 6px"}}>Workout Complete!</h2><p style={{fontSize:13,color:"#B4AEB8",marginBottom:14}}>{pop.w.name} — +{pop.w.xp} XP</p>{!pop.rated?<div style={{marginBottom:14}}><p style={{fontSize:12,color:"#B4AEB8",marginBottom:8}}>How did it feel?</p><div style={{display:"grid",gridTemplateColumns:"repeat(3, minmax(0, 1fr))",gap:8}}>{[["easy","\u{1F60C}","Easy"],["ok","\u{1F4AA}","Just right"],["hard","\u{1F975}","Tough"]].map(([k,e,l])=><button key={k} onClick={()=>rateEffort(k)} style={{background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"8px 4px",minHeight:56,color:"#F5F2EE",cursor:"pointer"}}><div style={{fontSize:20}}>{e}</div><div style={{fontSize:11,fontWeight:600,marginTop:2}}>{l}</div></button>)}</div></div>:<p style={{fontSize:12,color:"#7BD88F",marginBottom:14,lineHeight:1.5}}>{pop.rated==="easy"?"Noted! If it keeps feeling easy, your missions will step up.":pop.rated==="hard"?"Well done for finishing! Your next mission will be lighter.":"Perfect. We'll keep this level going."}</p>}<button onClick={()=>setPop(null)} style={{...BP,width:"100%"}}>Continue</button></>}
    {pop.type==="share"&&<><div style={{fontSize:56}}>{"\u{1F4E4}"}</div><h2 style={{fontSize:18,fontWeight:800,color:"#F5F2EE",margin:"10px 0"}}>Share Fitness Age!</h2><div style={{background:"radial-gradient(circle at 85% 0%, rgba(255,107,53,0.28), rgba(255,107,53,0) 62%), #16141B",borderRadius:16,padding:18,marginBottom:14}}><p style={{color:"#B4AEB8",fontSize:11}}>My Fitness Age</p><p style={{fontSize:44,fontWeight:900,color:"#7BD88F"}}>{pop.fa}</p><p style={{fontSize:12,color:"#B4AEB8"}}>Beat me? {"\u{1F9EC}"}</p></div><p style={{fontSize:11,color:"#B4AEB8",marginBottom:14}}>Screenshot & share!</p><button onClick={()=>setPop(null)} style={{...BP,width:"100%"}}>Done</button></>}
    {pop.type==="copied"&&<><div style={{fontSize:44}}>{"\u2705"}</div><h2 style={{fontSize:16,fontWeight:700,color:"#F5F2EE",margin:"8px 0"}}>Copied!</h2><button onClick={()=>setPop(null)} style={{...BS,width:"100%",marginTop:12}}>Close</button></>}
    {pop.type==="added"&&<><div style={{fontSize:44}}>{"\u2705"}</div><h2 style={{fontSize:16,fontWeight:700,color:"#F5F2EE",margin:"8px 0"}}>Added to Routine!</h2><p style={{fontSize:12,color:"#B4AEB8",marginBottom:8}}>{pop.r?.title} saved · +5 XP</p><button onClick={()=>setPop(null)} style={{...BS,width:"100%",marginTop:12}}>Close</button></>}
    {pop.type==="already"&&<><div style={{fontSize:44}}>{"\u{1F4CB}"}</div><h2 style={{fontSize:16,fontWeight:700,color:"#F5F2EE",margin:"8px 0"}}>Already in Routine</h2><p style={{fontSize:12,color:"#B4AEB8"}}>{pop.msg||"This workout is already saved"}</p><button onClick={()=>setPop(null)} style={{...BS,width:"100%",marginTop:12}}>OK</button></>}
    {pop.type==="night"&&<><div style={{fontSize:48}}>{"\u{1F319}"}</div><h2 style={{fontSize:20,fontWeight:800,color:"#F5F2EE",margin:"10px 0 6px"}}>{coachLang==="hi"?"Achhe se so jao":"Sleep well"}</h2><p style={{fontSize:13,color:"#B4AEB8",lineHeight:1.5,marginBottom:14}}>{coachLang==="hi"?"Subah ek tap mein neend confirm karna.":"In the morning, one tap confirms how long you slept."}</p><button onClick={()=>setPop(null)} style={{...BP,width:"100%",background:"#8CC8FF"}}>{coachLang==="hi"?"Good night":"Good night"}</button></>}
    {pop.type==="food"&&<><div style={{fontSize:44}}>{"\u{1F37D}\uFE0F"}</div><h2 style={{fontSize:16,fontWeight:700,color:"#F5F2EE",margin:"8px 0"}}>Food Logged! +5 XP</h2><p style={{fontSize:13,color:"#FF6B35",fontWeight:600}}>{pop.f?.name} — {pop.f?.cal} kcal</p><button onClick={()=>setPop(null)} style={{...BS,width:"100%",marginTop:12}}>Close</button></>}
    {pop.type==="proSuccess"&&<><div style={{fontSize:64}}>{"\u{1F389}"}</div><h2 style={{fontSize:22,fontWeight:900,color:"#F5F2EE",margin:"12px 0 6px"}}>Welcome to Pro!</h2><p style={{fontSize:13,color:"#B4AEB8",marginBottom:8,lineHeight:1.5}}>All AI features unlocked. Build your best body, the smart way!</p>{pop.paymentId&&<p style={{fontSize:10,color:"#666",marginBottom:14}}>Payment ID: {pop.paymentId}</p>}<button onClick={()=>setPop(null)} style={{...BP,width:"100%"}}>Let's Go!</button></>}
    {pop.type==="proError"&&<><div style={{fontSize:48}}>{"\u26A0\uFE0F"}</div><h2 style={{fontSize:18,fontWeight:800,color:"#F5F2EE",margin:"10px 0"}}>{pop.title||"Payment Issue"}</h2><p style={{fontSize:13,color:"#B4AEB8",marginBottom:14,lineHeight:1.5}}>{pop.msg}</p><button onClick={()=>setPop(null)} style={{...BS,width:"100%"}}>OK</button></>}
  </div></div>};

  const NAV_ICONS={
    home:<path d="M3 11l9-7 9 7v8a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z"/>,
    explore:<><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></>,
    pro:<><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16v4M17 18h4"/></>,
    challenges:<><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/></>,
    stats:<><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></>,
  };
  const Nav=()=>{if(["wo","ft","food","activity","insight"].includes(tab)||(tab==="pro"&&proView==="chat"))return null;return <nav aria-label="Main" className="nav-safe" style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,background:"rgba(11,10,14,0.94)",backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",borderTop:"1px solid rgba(255,255,255,0.08)",display:"grid",gridTemplateColumns:"repeat(5, minmax(0, 1fr))",padding:"8px 8px 10px",zIndex:50}}>{[{id:"home",l:"Home"},{id:"explore",l:"Explore"},{id:"pro",l:"Pro AI"},{id:"challenges",l:"Compete"},{id:"stats",l:"Profile"}].map(t=><button key={t.id} onClick={()=>setTab(t.id)} aria-current={tab===t.id?"page":undefined} style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4,minHeight:48,color:tab===t.id?"#FF6B35":"#8F8894"}}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={{fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}}>{NAV_ICONS[t.id]}</svg><span style={{fontSize:11,fontWeight:600}}>{t.l}</span></button>)}</nav>};

  // Swipe-right gesture for back navigation
  const handleTouchStart=(e)=>{const t=e.touches[0];touchStartRef.current={x:t.clientX,y:t.clientY,time:Date.now()}};
  const handleTouchEnd=(e)=>{
    const start=touchStartRef.current;if(!start.time)return;
    const t=e.changedTouches[0];const dx=t.clientX-start.x;const dy=t.clientY-start.y;const dt=Date.now()-start.time;
    // Must be: started near left edge, dragged right > 70px, mostly horizontal, fast enough
    if(start.x<50&&dx>70&&Math.abs(dy)<60&&dt<500){
      // Back navigation based on current tab
      if(tab==="wo"){setWa(null);setTab("home")}
      else if(tab==="ft"){setTab("home")}
      else if(tab==="food"){setTab("home")}
      else if(tab==="pro"){if(proView!=="home")setProView("home");else setTab("home")}
      else if(tab==="activity"){if(pedoActive)stopPedometer();if(runActive&&!hasBgRun())stopRun();setTab("home")}
      else if(tab!=="home"){setTab("home")}
    }
    touchStartRef.current={x:0,y:0,time:0};
  };

  return <div style={AS} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}><style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;font-family:'Outfit',sans-serif}html,body{background:#0B0A0E;overflow-x:hidden;min-height:100vh;min-height:100dvh}input:focus{outline:none}button:active{transform:scale(.97);transition:transform .1s}button{font-family:inherit}@keyframes xpFloat{0%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-120%) scale(1.3)}}@keyframes slideIn{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:translateX(0)}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes scanLine{0%{top:15%;opacity:0}50%{opacity:1}100%{top:85%;opacity:0}}@keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}@keyframes flick{0%,100%{transform:scale(1) rotate(-2deg)}50%{transform:scale(1.05,1.1) rotate(2deg)}}@keyframes ember{0%,100%{opacity:.3}50%{opacity:1}}@media (prefers-reduced-motion: reduce){.fs-anim{animation:none!important}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.6}}.screen-wrap{padding-top:calc(8px + env(safe-area-inset-top))!important;padding-bottom:calc(100px + env(safe-area-inset-bottom))!important}.nav-safe{padding-bottom:calc(10px + env(safe-area-inset-bottom))!important}::-webkit-scrollbar{display:none}`}</style>
    <div style={G1}/><div style={G2}/>
    {tab==="home"&&Home()}{tab==="explore"&&Explore()}{tab==="challenges"&&Challenges()}{tab==="stats"&&Stats()}{tab==="wo"&&Workout()}{tab==="ft"&&FTest()}{tab==="food"&&Food()}{tab==="activity"&&Activity()}{tab==="pro"&&Pro()}{tab==="insight"&&Insight()}
    {Paywall()}
    {showUpdateBanner&&<div style={{position:"fixed",top:`calc(env(safe-area-inset-top) + 8px)`,left:"50%",transform:"translateX(-50%)",width:"95%",maxWidth:410,background:"#FF6B35",borderRadius:14,padding:"12px 14px",zIndex:80,boxShadow:"0 8px 24px rgba(255,107,53,.35)",animation:"slideIn .4s ease-out",display:"flex",alignItems:"center",gap:10}}>
      <div style={{fontSize:24}}>{"\u{1F389}"}</div>
      <div style={{flex:1,minWidth:0}}>
        <p style={{fontSize:13,fontWeight:800,color:"#1B0D06",lineHeight:1.2}}>App Updated!</p>
        <p style={{fontSize:11,color:"#4A2412",lineHeight:1.3,marginTop:2}}>New features ready. Tap to refresh.</p>
      </div>
      <button onClick={dismissUpdate} style={{background:"#1B0D06",border:"none",borderRadius:10,padding:"7px 14px",color:"#FFB84D",fontSize:12,fontWeight:800,cursor:"pointer",flexShrink:0}}>Update</button>
    </div>}
    {Nav()}{Popup()}{Sheet()}{Dlg()}
    {xpa&&<div style={{position:"fixed",top:"40%",left:"50%",transform:"translate(-50%,-50%)",zIndex:200,animation:"xpFloat 2s ease-out forwards",pointerEvents:"none"}}><div style={{fontSize:32,fontWeight:900,color:"#FF6B35",textShadow:"0 0 30px #FF6B3560"}}>+{xpa} XP</div></div>}
  </div>
}

const AS={width:"100%",maxWidth:430,margin:"0 auto",minHeight:"100vh",background:"#0B0A0E",color:"#F5F2EE",fontFamily:"'Outfit',sans-serif",position:"relative",overflow:"hidden"};
const G1={position:"fixed",top:-200,right:-200,width:400,height:400,borderRadius:"50%",background:"radial-gradient(circle,rgba(255,107,53,.07) 0%,transparent 70%)",pointerEvents:"none",zIndex:0};
const G2={position:"fixed",bottom:-150,left:-150,width:350,height:350,borderRadius:"50%",background:"radial-gradient(circle,rgba(255,184,77,.04) 0%,transparent 70%)",pointerEvents:"none",zIndex:0};
const BP={background:"#FF6B35",border:"none",borderRadius:14,padding:"13px 24px",color:"#1B0D06",fontSize:15,fontWeight:700,cursor:"pointer",transition:"all .2s"};
const BS={background:"#211E27",border:"1px solid rgba(255,255,255,0.12)",borderRadius:14,padding:"13px 24px",color:"#F5F2EE",fontSize:15,fontWeight:600,cursor:"pointer"};
const BB={background:"#211E27",border:"1px solid rgba(255,255,255,0.12)",color:"#F5F2EE",fontSize:14,fontWeight:600,cursor:"pointer",padding:"10px 14px",borderRadius:10,display:"inline-flex",alignItems:"center",gap:6,minHeight:40,minWidth:40};
const IS={background:"#211E27",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"12px 14px",color:"#F5F2EE",fontSize:16,fontWeight:600,width:"100%",fontFamily:"Outfit,sans-serif"};
const OS={display:"flex",flexDirection:"column",justifyContent:"center",minHeight:"100vh",padding:32};
const OL={fontSize:20,fontWeight:700,color:"#F5F2EE",marginBottom:18};
const CB={border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:"13px 18px",fontSize:15,fontWeight:600,cursor:"pointer",marginBottom:8,width:"100%",textAlign:"left"};
const SP={background:"#211E27",borderRadius:10,padding:"5px 10px",display:"flex",alignItems:"center",gap:4};
const MC={background:"#16141B",borderRadius:14,padding:"10px 8px",textAlign:"center",border:"1px solid rgba(255,255,255,0.06)",display:"flex",flexDirection:"column",alignItems:"center",gap:2,cursor:"pointer"};
const WR={width:"100%",background:"#16141B",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:14,marginBottom:8,cursor:"pointer",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center"};
const WC={background:"#16141B",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:12,cursor:"pointer",textAlign:"left"};
const SB={background:"#00000060",border:"none",borderRadius:50,width:42,height:42,color:"#F5F2EE",fontSize:16,cursor:"pointer"};
