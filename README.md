# 📓 Sổ tay học tiếng Đức · Deutsch-Heft · German Notebook

Học tiếng Đức từ con số 0. Mỗi bài là một trang HTML, có đối chiếu 🇬🇧 tiếng Anh và 🇻🇳 tiếng Việt, phát âm bằng giọng đọc của trình duyệt và phần luyện tập tự chấm điểm.

## Cấu trúc

```
index.html          ← mục lục (tự tạo từ assets/lessons.js)
assets/
  style.css         ← giao diện chung
  app.js            ← hiển thị bài học, phát âm, luyện tập
  lessons.js        ← danh sách bài
lessons/
  bai-01.html … bai-05.html
```

## Thêm bài mới

1. Copy một file bài, ví dụ `lessons/bai-05.html` → `lessons/bai-06.html`.
2. Sửa `window.LESSON = { ... }` trong file mới.
3. Thêm 1 dòng vào `assets/lessons.js`.

### Các loại phần (section)

| type       | Dùng cho                          | Dữ liệu |
|------------|-----------------------------------|---------|
| `vocab`    | Từ vựng / mẫu câu                 | `items: [[de, phiên âm, en, vi, ghi chú?], ...]` |
| `grammar`  | Ngữ pháp, bảng, so sánh           | `html: "..."` (thêm `data-say="..."` để bấm nghe) |
| `dialog`   | Hội thoại                         | `lines: [[người nói, de, en, vi], ...]` |
| `alphabet` | Lưới chữ cái                      | `letters: [[chữ, tên, từ ví dụ, phiên âm, en, vi, chú ý?], ...]` |

### Luyện tập (`quiz`)

- `kinds`: `meaning`, `listen`, `reverse`, `article`, `letter`. Câu hỏi được tạo tự động từ các phần `vocab`.
- `custom`: câu hỏi tự viết, dạng `{ q: "Ich ___ Nam.", opts: [...], a: "heiße", en, vi, why }`.
- `count`: số câu mỗi lượt.
