export interface UserBadgeItem {
    id: number;
    slug: string;
    name: string;
    description: string;
    icon: string;
    color: string;
    category: string;
    rarity: 'legendary' | 'epic' | 'rare' | 'common' | string;
    awarded_at: string | null;
    note?: string | null;
}

export interface RecentNotificationItem {
    id: number;
    type: string;
    title: string;
    body: string;
    action_url: string | null;
    is_read: boolean;
    created_at: string;
}

export interface AdPlacementItem {
    id: number;
    title: string;
    slot_key: string;
    ad_type: 'internal_promo' | 'custom_html';
    badge_text: string;
    description: string | null;
    cta_text: string | null;
    target_url: string | null;
    image_url: string | null;
    custom_html: string | null;
    accent_color: string;
    click_track_url: string;
}

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
    points: number;
    can_learn: boolean;
    can_teach: boolean;
    is_minor: boolean;
    guardian_consent_status: 'not_required' | 'pending' | 'approved';
    is_admin_panel: boolean;
    roles: string[];
    role_names: string[];
    permissions: string[];
    badges?: UserBadgeItem[];
    unread_notifications_count: number;
    recent_notifications: RecentNotificationItem[];
    unread_messages_count: number;
    pending_tutor_bookings_count: number;
    message_requests_count: number;
    profile: {
        school_type: string | null;
        grade_level: string | null;
        city: string | null;
    } | null;
    tutor_profile: {
        id: number;
        is_verified: boolean;
        is_visible: boolean;
        hourly_rate: number;
    } | null;
}

export interface PlatformInfo {
    name: string;
    tagline: string;
    maintenance_mode: boolean;
    logo_url: string | null;
    contact_email: string;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
    warning?: string | null;
    info?: string | null;
}

export interface DisplayPreferences {
    theme: 'light' | 'dark' | 'system';
    ui_scale: 100 | 108 | 115 | 122 | number;
    locale: 'pl' | 'en';
    reduced_motion: boolean;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & {
    auth: {
        user: AuthUser | null;
    };
    platform: PlatformInfo;
    preferences?: DisplayPreferences;
    ads: Record<string, AdPlacementItem>;
    flash: FlashMessages;
};

export interface SubjectItem {
    id: number;
    name: string;
    slug: string;
    icon: string;
    color: string;
    description?: string | null;
    sort_order?: number;
    is_active?: boolean;
    tutors_count?: number;
    questions_count?: number;
}

export interface TutorCardItem {
    id: number;
    name: string;
    avatar_url: string | null;
    cover_url?: string | null;
    accent_color?: string;
    city: string | null;
    school_type: string | null;
    grade_level: string | null;
    headline: string;
    achievements_highlight?: string | null;
    tagline?: string | null;
    bio: string;
    hourly_rate: number;
    response_time_minutes?: number;
    break_between_lessons_minutes?: number;
    rating_avg: number;
    reviews_count: number;
    lessons_completed_count: number;
    is_verified: boolean;
    is_promoted?: boolean;
    promoted_until?: string | null;
    is_accepting_students: boolean;
    education_levels: string[];
    badges?: UserBadgeItem[];
    subjects: {
        id: number;
        name: string;
        slug: string;
        color: string;
        level: string;
        price_per_hour: number | null;
    }[];
    availability_summary: string[];
    is_favorite?: boolean;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface PaginatedData<T> {
    data: T[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}
