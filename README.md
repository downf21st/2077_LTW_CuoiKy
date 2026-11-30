# Cooked: Sổ tay công thức nấu ăn

Cooked là web app một trang (SPA) để xem, tìm kiếm và đăng công thức nấu ăn. Người dùng có thể đánh giá món, lưu món yêu thích, lên thực đơn cho cả tuần và nấu theo từng bước.

Dự án không dùng database và không dùng JWT. Dữ liệu nằm trong các file JSON ở `server/data`, còn đăng nhập và phân quyền là cơ chế giả lập cho bài tập (xem mục [Giới hạn đã biết](#giới-hạn-đã-biết)).

## Website làm được gì

**Khách (chưa đăng nhập)**

- Xem danh sách công thức, tìm theo tên.
- Lọc theo loại món, thời gian nấu, độ khó.
- Nhập nhiều nguyên liệu để xem những món khớp nhiều nhất.
- Xem chi tiết món, các đánh giá, và nấu theo từng bước ở chế độ nấu ăn (Cooking Mode).
- Đăng ký nhận bản tin công thức qua email ở chân trang.

**Thành viên**

- Đăng, sửa, xóa công thức của mình, có ảnh tải lên. Form cho thêm hoặc bớt dòng nguyên liệu, dụng cụ và bước làm. Món mới hoặc món vừa sửa ở trạng thái chờ duyệt.
- Chấm 1 đến 5 sao và bình luận (mỗi món một lần).
- Lưu món yêu thích.
- Xếp thực đơn 7 ngày × 3 bữa. Từ thực đơn, web gộp các nguyên liệu trùng tên và đơn vị thành danh sách đi chợ (có thể đánh dấu đã mua và in thực đơn).
- Sửa hồ sơ (tên, tên người dùng, giới thiệu, ảnh đại diện).

**Admin**

- Duyệt hoặc từ chối công thức mới (từ chối phải có lý do).
- Ẩn hoặc hiện lại bình luận vi phạm (điểm sao vẫn được tính).
- Quản lý loại món.
- Xem thống kê và các món được đánh giá cao nhất.

**Chung:** giao diện sáng/tối (lưu lựa chọn, theo cài đặt hệ điều hành nếu chưa chọn), responsive cho mobile và máy tính.

## Công nghệ

| Phần | Công nghệ |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Redux Toolkit (thực đơn tuần), Context API (người dùng giả lập, giao diện sáng/tối), CSS thuần với biến CSS |
| Backend | Node.js, Express 5, Multer (upload ảnh), node-cron và Nodemailer (bản tin, tùy chọn), dotenv |
| Dữ liệu | File JSON trong `server/data` |

## Yêu cầu

- **Node.js 20.19 trở lên** (hoặc 22.12 trở lên). Vite 8 không chạy trên Node 18.
- npm
- Git

## Cài đặt

```bash
git clone https://github.com/downf21st/2077_LTW_CuoiKy.git
cd 2077_LTW_CuoiKy

cd server
npm install

cd ../client
npm install
```

## Dữ liệu và seed

Repo đã có sẵn dữ liệu trong `server/data` (622 công thức, loại món, tài khoản demo), nên **không cần chạy seed** để thử ngay.

```bash
cd server
npm run seed
```

Lệnh `seed` chỉ **tạo những file còn thiếu** (`users.json`, `recipes.json`, `categories.json`, `menus.json`) và bổ sung vài đánh giá mẫu cùng hai công thức chờ duyệt nếu chưa có. Lệnh này **không ghi đè** file đã tồn tại, nên chạy lại nhiều lần vẫn an toàn.

Muốn đưa dữ liệu về trạng thái sạch, sao chép thư mục `server/data` ra chỗ khác, xóa file muốn làm lại rồi chạy `npm run seed`. Lưu ý: nếu xóa `recipes.json`, seed chỉ tạo lại 3 công thức mẫu và 2 công thức chờ duyệt, không phải 622 công thức đầy đủ.

Nguyên liệu có dạng `{ "name": "...", "quantity": 100, "unit": "g" }`. Server và form chỉ nhận 4 đơn vị: `g`, `ml`, `muỗng canh`, `muỗng cà phê`. Bộ 622 công thức đã được chuẩn hóa tên và đơn vị bằng `server/standardizeIngredients.js`, mỗi tên nguyên liệu chỉ còn một đơn vị, nên danh sách đi chợ gộp được trọn vẹn. Bản sao trước khi chuẩn hóa nằm ở `server/data/recipes.before-ingredient-standardize.json`.

## Chạy dự án

Mở hai cửa sổ terminal.

Terminal 1, server:

```bash
cd server
npm start
```

Server chạy ở http://localhost:5000 (đổi cổng bằng biến môi trường `PORT`).

Terminal 2, client:

```bash
cd client
npm run dev
```

Mở http://localhost:5173 trên trình duyệt.

Client gọi API ở `http://localhost:5000/api` theo mặc định. Nếu server chạy ở địa chỉ khác, tạo file `client/.env` với nội dung:

```text
VITE_API_URL=http://localhost:5000/api
```

Ảnh tải lên được lưu ở `server/public/uploads` (thư mục tự được tạo khi cần) và truy cập qua `/uploads/<tên-file>`. Chỉ nhận ảnh JPG hoặc PNG, tối đa 2 MB. Phần lớn ảnh món trong dữ liệu mẫu là đường dẫn tới website bên ngoài nên cần có kết nối mạng để hiển thị.

### Bản tin email (không bắt buộc)

Bản tin chỉ chạy khi cấu hình SMTP. Sao chép `server/.env.example` thành `server/.env` (đúng thư mục `server`, không đặt ở thư mục gốc) và điền thông tin. Nếu chưa cấu hình, server vẫn chạy bình thường và in thông báo lịch gửi đang tắt. Chi tiết ở [`server/README.md`](server/README.md). Không commit file `.env`.

Ví dụ dùng Gmail:

1. Bật Xác minh 2 bước cho tài khoản Gmail, rồi tạo Mật khẩu ứng dụng (16 ký tự, bỏ dấu cách). Không dùng mật khẩu đăng nhập Gmail.
2. Điền `server/.env`:

   ```text
   NEWSLETTER_SMTP_HOST=smtp.gmail.com
   NEWSLETTER_SMTP_PORT=587
   NEWSLETTER_SMTP_SECURE=false
   NEWSLETTER_SMTP_USER=ten-gmail@gmail.com
   NEWSLETTER_SMTP_PASS=mat-khau-ung-dung-16-ky-tu
   NEWSLETTER_FROM="Cooked <ten-gmail@gmail.com>"
   ```

3. Chạy `npm start` trong `server`. Log phải có dòng `Newsletter schedule enabled (...)`.
4. Gửi thử ngay mà không cần chờ 09:00: đăng ký một email ở chân trang, rồi chạy:

   ```bash
   cd server
   node -e "require('dotenv').config(); require('./services/newsletterService').sendScheduledNewsletter().then(console.log).catch(console.error)"
   ```

Kết quả `{ sent: 1, failed: 0, recipeId: '...' }` là gửi thành công. Các kết quả khác:

| Kết quả | Nguyên nhân |
| --- | --- |
| `{ skipped: true, reason: 'SMTP is not configured.' }` | Thiếu `NEWSLETTER_SMTP_HOST` hoặc `NEWSLETTER_FROM`, hoặc file `.env` không nằm trong `server`, hoặc lệnh không chạy từ thư mục `server` |
| `{ skipped: true, reason: 'No active subscribers.' }` | Chưa có email nào đăng ký, hoặc tất cả đã hủy |
| `{ skipped: true, reason: 'No approved recipes.' }` | Chưa có công thức nào ở trạng thái `approved` |
| `failed` lớn hơn 0 | SMTP từ chối: sai mật khẩu ứng dụng hoặc sai `NEWSLETTER_SMTP_USER`. Xem log `Newsletter delivery failed` |

### Biến môi trường

| File | Biến | Mặc định | Ý nghĩa |
| --- | --- | --- | --- |
| `client/.env` | `VITE_API_URL` | `http://localhost:5000/api` | Địa chỉ API mà client gọi |
| `server/.env` | `PORT` | `5000` | Cổng server |
| `server/.env` | `NEWSLETTER_SMTP_HOST` | trống | Máy chủ SMTP. Để trống thì tắt bản tin |
| `server/.env` | `NEWSLETTER_SMTP_PORT` | `587` | Cổng SMTP |
| `server/.env` | `NEWSLETTER_SMTP_SECURE` | `true` nếu cổng là 465, ngược lại `false` | Dùng TLS ngay từ đầu kết nối |
| `server/.env` | `NEWSLETTER_SMTP_USER`, `NEWSLETTER_SMTP_PASS` | trống | Tài khoản SMTP. Phải đặt cùng nhau hoặc để trống cả hai |
| `server/.env` | `NEWSLETTER_FROM` | trống | Địa chỉ người gửi. Bắt buộc để bật bản tin |
| `server/.env` | `NEWSLETTER_SERVER_URL` | `http://localhost:5000` | Dùng cho link hủy đăng ký và ảnh trong email |
| `server/.env` | `NEWSLETTER_CLIENT_URL` | `http://localhost:5173` | Dùng cho link xem công thức trong email |
| `server/.env` | `NEWSLETTER_CRON` | `0 9 * * *` | Lịch gửi (cú pháp cron) |
| `server/.env` | `NEWSLETTER_TIMEZONE` | `Asia/Ho_Chi_Minh` | Múi giờ của lịch gửi |

### Lệnh hữu ích

| Thư mục | Lệnh | Việc làm |
| --- | --- | --- |
| `server` | `npm start` | Chạy server |
| `server` | `npm run dev` | Chạy server với nodemon (tự khởi động lại) |
| `server` | `npm run seed` | Tạo dữ liệu còn thiếu |
| `client` | `npm run dev` | Chạy client ở chế độ phát triển |
| `client` | `npm run build` | Build bản sản xuất ra `client/dist` |
| `client` | `npm run lint` | Kiểm tra ESLint |

## Tài khoản demo

Sau khi đăng nhập, `userId` và vai trò được lưu vào Context và LocalStorage. Mật khẩu dưới đây chỉ để thử nghiệm.

| Vai trò | Email | Mật khẩu | `id` | Truy cập được |
| --- | --- | --- | --- | --- |
| Khách | không cần đăng nhập | | | `/`, `/recipe/:id`, `/login`, `/register` và chế độ nấu ăn |
| Thành viên | member@cooked.test | member123 | `user-001` | thêm `/my-account/*`, `/recipe/create`, `/recipe/edit/:id` |
| Admin | admin@cooked.test | admin123 | `user-002` | thêm `/admin/*` |

Có thể tự đăng ký thêm tài khoản thành viên ở `/register`. Thành viên vào `/admin` sẽ bị chuyển sang trang không có quyền. Người chưa đăng nhập vào trang thành viên sẽ được chuyển về `/login`.

## Các trang chính

| Đường dẫn | Trang |
| --- | --- |
| `/` | Trang chủ: tìm kiếm, bộ lọc, danh sách món |
| `/recipe/:id` | Chi tiết món, đánh giá, bình luận |
| `/recipe/:id/cooking-mode` | Chế độ nấu ăn từng bước của một món |
| `/cooking-mode-emty` | Chế độ nấu ăn khi chưa chọn món |
| `/login`, `/register` | Đăng nhập, đăng ký |
| `/my-account/profile` | Thông tin tài khoản |
| `/my-account/my-recipes` | Công thức của tôi |
| `/my-account/favorites` | Món yêu thích |
| `/my-account/weekly-menu` | Thực đơn tuần và danh sách đi chợ |
| `/recipe/create`, `/recipe/edit/:id` | Tạo và sửa công thức |
| `/admin/dashboard` | Thống kê |
| `/admin/pending-recipes` | Duyệt công thức |
| `/admin/categories` | Quản lý loại món |
| `/admin/comments` | Quản lý bình luận |
| `/unauthorized` | Báo không đủ quyền |
| `*` | Trang 404 |

## API

Server Express có **25 endpoint**, trả JSON, dùng đúng các method GET, POST, PUT và DELETE. Lỗi có dạng `{ "success": false, "message": "..." }` với mã 400, 401, 403, 404, 409, 413 hoặc 415 tùy trường hợp. Mô tả đầy đủ tham số và quy tắc từng endpoint nằm ở [`server/README.md`](server/README.md).

| Nhóm | Endpoint |
| --- | --- |
| Công thức | `GET /api/recipes`, `GET /api/recipes/:id`, `POST /api/recipes`, `PUT /api/recipes/:id`, `DELETE /api/recipes/:id` |
| Đánh giá | `POST /api/recipes/:id/reviews`, `PUT /api/recipes/:id/reviews/:reviewId` (admin ẩn/hiện) |
| Duyệt món | `PUT /api/recipes/:id/status` (admin) |
| Loại món | `GET`, `POST /api/categories`, `PUT`, `DELETE /api/categories/:id` (ghi chỉ admin) |
| Người dùng | `POST /api/users/login`, `POST /api/users/register`, `PUT /api/users/:id` |
| Yêu thích | `GET`, `POST /api/users/:id/favorites`, `DELETE /api/users/:id/favorites/:recipeId` |
| Thực đơn | `GET`, `PUT`, `DELETE /api/menus/:userId` (chỉ chính chủ) |
| Admin | `GET /api/reviews`, `GET /api/stats` |
| Bản tin | `POST /api/newsletter/subscribe`, `GET /api/newsletter/unsubscribe/:token` |

Bộ test Postman nằm ở `server/Cooked API.postman_collection.json` (cách dùng xem `server/README.md`).

## Phân quyền và bảo mật

- Client gửi header `x-user-id` trong các request cần đăng nhập.
- Server tra `id` đó trong `server/data/users.json` để lấy vai trò thật, **không tin** vai trò do client gửi.
- Mật khẩu được lưu dạng băm scrypt, không lưu mật khẩu gốc.
- Quyền được kiểm tra ở server: sửa hoặc xóa món chỉ dành cho tác giả hoặc admin, thực đơn chỉ chính chủ, các endpoint quản trị chỉ admin.

## Giới hạn đã biết

- **Đăng nhập là giả lập.** Không có token: ai biết `id` người dùng (ví dụ `user-002` là admin) và gửi `x-user-id` đó đều được coi là người dùng đó. Chỉ phù hợp để học và demo trên máy cá nhân, không đưa lên Internet công khai.
- **Dữ liệu là file JSON.** Các thao tác ghi được xếp hàng trong một tiến trình Node.js và ghi qua file tạm để tránh ghi đè nhau. Cách này phù hợp một server chạy một tiến trình, không phù hợp chạy nhiều bản cùng lúc.
- **Trang chủ tải toàn bộ công thức** (theo lô 100 món) rồi tìm và lọc ngay trên trình duyệt. API cũng hỗ trợ lọc phía server (`category`, `maxTime`, `difficulty`, `ingredients`, `status`, `page`, `limit`) và trả `matchCount` khi tìm theo nguyên liệu.
- Thực đơn lưu bản chụp tên, ảnh và nguyên liệu tại lúc thêm món, nên nếu công thức bị sửa sau đó thì thực đơn vẫn giữ số liệu cũ.
- Danh sách đi chợ chỉ gộp các nguyên liệu cùng tên và cùng đơn vị, không quy đổi đơn vị.
- Ảnh trong dữ liệu mẫu dẫn tới các website bên ngoài, nên có thể không hiển thị khi mất mạng hoặc khi nguồn đổi đường dẫn.
- **Khi đưa lên hosting.** Dữ liệu JSON và ảnh tải lên được ghi vào ổ đĩa của server, nên hosting có ổ đĩa tạm (ví dụ Railway bản miễn phí) sẽ mất thay đổi mỗi lần deploy lại. Hosting miễn phí thường chặn cổng SMTP (25, 465, 587), vì vậy bản tin chỉ gửi được khi chạy trên máy cá nhân hoặc hosting cho phép SMTP.

## Đối chiếu yêu cầu kỹ thuật

| Nhóm | Nơi thể hiện trong code |
| --- | --- |
| Giao diện | HTML ngữ nghĩa, CSS thuần với biến CSS (`client/src/styles/variables.css`), responsive, giao diện sáng/tối |
| ES6 | Arrow function, destructuring, spread/rest, template string, `async/await` |
| Component và State | Các component trong `client/src/components` (Header, Sidebar, Footer, RecipeCard, FilterBar, SearchBar, IngredientInput, StepForm, ReviewForm, ReviewList, StarRating, WeeklyMenu, ...), form dùng Controlled Components và có validate |
| React Hooks | `useState`, `useEffect` (có cleanup), `useRef`, `useMemo`; hook tự viết trong `client/src/hooks`: `useDebounce`, `useFetch`, `useMenuSync`, `useAuth`, `useTheme` |
| Routing | `client/src/App.jsx`: route lồng nhau (`/my-account`, `/admin`), route động `/recipe/:id`, `ProtectedRoute` theo vai trò, trang 404, `useNavigate` |
| Quản lý state | Context API: `AuthContext`, `ThemeContext`. Redux Toolkit: `menuSlice` cho thực đơn tuần |
| REST API | Express theo mô hình routes, controllers, middlewares; middleware xử lý lỗi, Multer lọc `.jpg` và `.png`, giới hạn dung lượng |

## Cấu trúc thư mục

```text
2077_LTW_CuoiKy
|-- client                 React (Vite)
|   |-- src
|       |-- components     Header, Sidebar, RecipeCard, FilterBar, WeeklyMenu, ...
|       |-- pages          Home, RecipeDetail, RecipeForm, CookingMode, MyAccount, Admin, ...
|       |-- hooks          useDebounce, useFetch, useMenuSync, useAuth, useTheme
|       |-- redux          store, menuSlice
|       |-- context        AuthContext, ThemeContext
|       |-- styles         variables.css (màu sáng/tối), fonts, reset
|       |-- utils          validate, gộp nguyên liệu thực đơn
|       |-- api.jsx        Hàm gọi API
|-- server                 Express
    |-- routes
    |-- controllers
    |-- middlewares        attachUser, upload (Multer), errorHandler, serializeRecipeWrites
    |-- services           Gửi bản tin
    |-- utils              Khóa ghi file, tính điểm đánh giá
    |-- data               users.json, recipes.json, categories.json, menus.json, favorites.json, newsletter-subscribers.json (tự tạo, không commit)
    |-- public/uploads     Ảnh người dùng tải lên (không commit)
    |-- seed.js            Tạo dữ liệu còn thiếu
```

Trong `server` còn ba script xử lý dữ liệu đã dùng một lần để làm sạch bộ công thức (`normalizeRecipes.js`, `standardizeIngredients.js`, `fetchRecipeSourceImages.js`). Chúng đọc file nguồn ngoài repo nên không cần chạy khi cài đặt bình thường.
