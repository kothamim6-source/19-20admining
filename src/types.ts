export interface VipInfo {
  tier: 'bronze' | 'silver' | 'gold';
  label: string;
  bonusPercent: number;
  withdrawFeePercent: number;
  nextTierLabel: string | null;
  nextTargetAds: number;
  nextTargetRefs: number;
}

export interface MinerLevelInfo {
  level: number;
  title: string;
  xp: number;
  currentLevelFloor: number;
  nextLevelXp: number;
  progressPct: number;
}

export interface AchievementItem {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  metric: 'ads' | 'streak' | 'referrals';
  target: number;
  rewardCoins: number;
  progress: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface UserNotification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: 'reward' | 'payment' | 'withdrawal' | 'system' | 'referral';
  read: boolean;
  created_at: number;
}

export interface UserProfile {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  status: 'active' | 'banned';
  coins: number;
  total_ads_viewed: number;
  total_views_received: number;
  auto_play_expires_at: number;
  referred_by_uid?: string | null;
  referral_count: number;
  referral_coins_earned: number;
  referral_blocked_reason?: string | null;
  last_checkin_date: string;
  checkin_streak: number;
  daily_ads_date: string;
  daily_ads_count: number;
  daily_coins_earned: number;
  daily_mission_claimed: boolean;
  weekly_ads_week?: string;
  weekly_ads_count?: number;
  weekly_coins_earned?: number;
  monthly_ads_month: string;
  monthly_ads_count: number;
  monthly_coins_earned: number;
  today_date?: string;
  current_week?: string;
  current_month?: string;
  vip?: VipInfo;
  spin_tickets?: number;
  spin_ads_progress?: number;
  total_spins_used?: number;
  claimed_badges?: string[];
  miner_level?: MinerLevelInfo;
  achievements?: AchievementItem[];
  unread_notifications?: number;
  last_mystery_box_at?: number;
  created_at: number;
  links_count?: number;
  register_ip?: string;
  last_ip?: string;
  device_id?: string;
}

export interface PublicAd {
  id: number;
  owner_uid: string;
  code: string;
  title: string;
  url: string;
  domain: string;
  duration_seconds: number;
  base_reward_coins?: number;
  vip_bonus_coins?: number;
  reward_coins: number;
  owner_cost_coins?: number;
  is_admin_ad: boolean;
  is_boosted?: boolean;
  boost_expires_at?: number;
  views_count: number;
  is_own: boolean;
  cooldown_active: boolean;
  cooldown_remaining_seconds?: number;
}

export interface HourlyClickStats {
  clicksCount: number;
  maxClicks: number;
  nextSlotSeconds: number;
}

export interface UserLink {
  id: number;
  owner_id: number | null;
  owner_uid: string;
  code: string;
  title: string;
  url: string;
  domain: string;
  duration_seconds: number;
  reward_coins: number;
  is_admin_ad: boolean;
  status: 'active' | 'paused';
  views_count: number;
  boost_expires_at?: number;
  is_pinned?: boolean;
  created_at: number;
}

export interface WithdrawalItem {
  id: number;
  user_id: number;
  user_uid: string;
  user_name: string;
  gateway: 'bkash' | 'nagad';
  account_number: string;
  coins_amount: number;
  gross_bdt_amount?: number;
  fee_percent?: number;
  bdt_amount: number;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string;
  created_at: number;
  processed_at: number | null;
}

export interface PaymentItem {
  id: number;
  user_id: number;
  user_uid: string;
  user_name: string;
  type: 'recharge' | 'subscription';
  plan_days: number;
  coins_amount: number;
  bdt_amount: number;
  gateway: 'bkash' | 'nagad';
  sender_number: string;
  trx_id: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string;
  created_at: number;
  processed_at: number | null;
}

export interface AppSettings {
  bkash_number: string;
  nagad_number: string;
  coins_per_10_bdt: string;
  min_withdraw_coins: string;
  owner_view_cost_coins: string;
  welcome_bonus_coins: string;
  require_min_5_links: string;
  auto_play_enabled: string;
  plan_1_days: string;
  plan_2_days: string;
  plan_3_days: string;
  plan_7d_bdt: string;
  plan_15d_bdt: string;
  plan_30d_bdt: string;
  allow_coin_subscription: string;
  referral_signup_bonus_coins: string;
  referral_commission_percent: string;
  daily_checkin_coins: string;
  daily_mission_target_ads: string;
  daily_mission_reward_coins: string;
  hourly_max_clicks: string;
  ad_cooldown_minutes: string;
  require_ad_click: string;
  reward_10s_coins: string;
  reward_15s_coins: string;
  reward_20s_coins: string;
  reward_30s_coins: string;
  reward_45s_coins: string;
  reward_60s_coins: string;
  cost_10s_coins: string;
  cost_15s_coins: string;
  cost_20s_coins: string;
  cost_30s_coins: string;
  cost_45s_coins: string;
  cost_60s_coins: string;
  boost_cost_coins: string;
  boost_duration_hours: string;
  vip_bronze_fee_pct: string;
  vip_silver_ads: string;
  vip_silver_refs: string;
  vip_silver_bonus_pct: string;
  vip_silver_fee_pct: string;
  vip_gold_ads: string;
  vip_gold_refs: string;
  vip_gold_bonus_pct: string;
  vip_gold_fee_pct: string;
  prevent_same_ip_device_referral: string;
  site_notice_text: string;
  spin_enabled: string;
  spin_daily_free: string;
  spin_ads_per_ticket: string;
  mystery_box_enabled: string;
  mystery_box_cooldown_minutes: string;
  mystery_box_min_coins: string;
  mystery_box_max_coins: string;
  weekly_prize_enabled: string;
  weekly_prize_1_coins: string;
  weekly_prize_2_coins: string;
  weekly_prize_3_coins: string;
}

export interface ReferralMember {
  uid: string;
  name: string;
  total_ads_viewed: number;
  created_at: number;
}

export interface LeaderboardEntry {
  rank: number;
  uid: string;
  name: string;
  ads_viewed: number;
  coins_earned: number;
}

export interface WeeklyPrizeWinner {
  rank: number;
  uid: string;
  name: string;
  ads_viewed: number;
  coins_earned: number;
  prize_coins: number;
}

export interface WeeklyPrizeRecord {
  week: string;
  awarded_at: number;
  winners: WeeklyPrizeWinner[];
}

export interface WeeklyPrizesConfig {
  enabled: boolean;
  prize1: number;
  prize2: number;
  prize3: number;
  currentWeekAwarded: boolean;
}

export interface SpecialTaskItem {
  id: number;
  title: string;
  description: string;
  url: string;
  platform: 'telegram' | 'youtube' | 'website' | 'social';
  reward_coins: number;
  total_completed: number;
  completed: boolean;
  created_at: number;
}

export interface AdminSpecialTaskItem {
  id: number;
  title: string;
  description: string;
  url: string;
  platform: 'telegram' | 'youtube' | 'website' | 'social';
  reward_coins: number;
  completed_user_ids: number[];
  status: 'active' | 'paused';
  created_at: number;
}

export interface RedeemCodeItem {
  id: number;
  code: string;
  coins_reward: number;
  max_uses: number;
  used_user_ids: number[];
  status: 'active' | 'paused';
  created_at: number;
  expires_at: number;
}
