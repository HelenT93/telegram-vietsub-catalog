export type MovieStatus = 'completed' | 'ongoing' | 'subtitling';
export type AccessType = 'free' | 'paid';

export interface Movie {
  id: string;
  slug: string;
  title_vi: string;
  title_original: string;
  synopsis: string;
  poster_url: string;
  genre: string[];
  episode_total: number;
  episode_released: number;
  /** Số mùa đã ra (kể cả mùa đang ra). Lấy từ hồ sơ tìm phim cùng chị. */
  seasons: number;
  /** Mục này là mùa thứ mấy của bộ phim — chỉ dùng khi mục đại diện cho
   * RIÊNG 1 mùa (vd mục mùa 2 của Trướng có season_number = 2, seasons = 1).
   * Không có trường này thì nhãn mùa lấy từ seasons. */
  season_number?: number;
  /** Cặp nhân vật chính, vd "Tiêu Lệ × Ôn Tục Xuân". Bỏ trống nếu chưa xác minh. */
  leads?: string | null;
  status: MovieStatus;
  access_type: AccessType;
  /** Giá tham khảo (VND). Chỉ có ý nghĩa khi access_type = 'paid'. */
  display_price_vnd: number | null;
  /** Phim có cảnh nóng — hiển thị ký hiệu [18+] trước tên phim.
   * Nguồn: dấu ⚡ trên poster tổng hợp đã duyệt (có cảnh uncut). */
  is_adult?: boolean;
  /** Nhãn tuổi hiển thị thay cho mặc định "18+", vd "21+". Chỉ dùng khi is_adult = true. */
  age_rating?: string;
  /** Hậu tố giá, vd "/mùa" khi giá tính theo mùa. Chỉ dùng khi access_type = 'paid'. */
  price_note?: string | null;
  is_featured: boolean;
  /** URL channel công khai — chỉ dùng cho phim miễn phí. Phim trả phí KHÔNG có URL ở đây. */
  public_url: string | null;
  published_at: string;
  updated_at: string;
}

export type SortKey = 'updated' | 'title' | 'episodes';

/**
 * Combo mua chung nhiều bộ với giá ưu đãi (vd 2 bộ 60.000 ₫ lẻ -> 50.000 ₫/combo).
 * Không phải 1 bộ phim: không có poster riêng, số tập hay trạng thái — thẻ combo
 * dùng poster của các phim trong combo và tính tiền tiết kiệm từ giá lẻ của chúng.
 */
export interface Combo {
  id: string;
  slug: string;
  title_vi: string;
  synopsis: string;
  /** Slug các phim trong combo, theo thứ tự hiển thị. */
  movie_slugs: string[];
  /** Giá combo (VND). */
  display_price_vnd: number;
  /** Hậu tố giá, vd "/combo". */
  price_note?: string | null;
  updated_at: string;
}

/**
 * Một gói Member — xem không giới hạn các phim trong gói với giá tháng cố
 * định. Chỉ có gói tháng. Có 3 gói: Không 18+, 18+ và Chung (toàn kho).
 * Dữ liệu sống trong public/data/movies.json (top-level `memberships`,
 * mảng các gói; khóa `membership` đơn lẻ cũ vẫn được loader chấp nhận).
 */
export interface Membership {
  id: string;
  name: string;
  /** Giá 1 tháng (VND). */
  price_monthly_vnd: number;
  /** Slug các phim trong gói, theo thứ tự hiển thị. */
  movie_slugs: string[];
  /** Tổng giá mua lẻ của các phim trong gói (VND). */
  retail_total_vnd: number;
  /** Deep link mở bot với /start=membership. */
  bot_deep_link: string;
  /** Ghi chú hiển thị (vd. phim mới vào gói cùng lúc với bán lẻ). */
  note?: string;
  /** Gói còn tăng thêm phim mới theo thời gian. */
  grows?: boolean;
  rules: {
    /** Phim mới ra bán lẻ trước bao nhiêu tuần rồi mới vào gói (0 = vào gói cùng lúc với bán lẻ). */
    new_movie_retail_first_weeks: number;
    /** Cứ từng này đồng đã mua lẻ phim trong gói thì đổi 1 tháng miễn phí. */
    prior_purchase_credit_vnd_per_month: number;
    /** Số tháng miễn phí quy đổi tối đa. */
    prior_purchase_credit_max_months: number;
    /** Phim 18+ không nằm trong gói. */
    adult_excluded: boolean;
    /** Hết hạn thì thu quyền xem gói. */
    expire_revokes_access: boolean;
  };
  updated_at: string;
}

