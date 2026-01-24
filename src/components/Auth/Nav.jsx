import { Link, NavLink, useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = async (e) => {
    e.preventDefault();
    try {
      await supabase.auth.signOut();
      navigate("/");
    } catch (error) {
      console.error("Error logging out:", error.message);
    }
  };

  return (
    <nav className="bg-white z-50 shadow-md p-4 fixed top-0 left-0 right-0 flex justify-between items-center">
      <Link className="text-xl font-bold text-green-600">
        LeadManager
      </Link>

      <ul className="flex gap-6">
        <li>
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              isActive ? "text-green-600 font-semibold" : "text-gray-600"
            }
          >
            Dashboard
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/leads"
            className={({ isActive }) =>
              isActive ? "text-green-600 font-semibold" : "text-gray-600"
            }
          >
            My Leads
          </NavLink>
        </li>
        <li>
          <button
            onClick={handleLogout}
            className="text-gray-600 hover:text-green-600 font-semibold cursor-pointer"
          >
            Logout
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
