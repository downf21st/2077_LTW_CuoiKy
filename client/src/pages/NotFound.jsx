import { Link } from "react-router-dom";
import recipeIcon from "../assets/recipe-empty.svg";
import "./NotFound.css";

export default function NotFound() {
  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <div className="not-found__content">
        <img
          className="not-found__icon"
          src={recipeIcon}
          alt=""
          aria-hidden="true"
        />
        <p className="not-found__code" aria-hidden="true">
          404
        </p>
        <h1 className="not-found__title" id="not-found-title">
          <span className="not-found__sr-only">404: </span>
          Trang này không có trong thực đơn
        </h1>
        <p className="not-found__description">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.
        </p>
        <Link className="not-found__home" to="/">
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
