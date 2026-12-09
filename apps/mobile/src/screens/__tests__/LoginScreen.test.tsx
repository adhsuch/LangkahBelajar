import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { LoginScreen } from "../LoginScreen";
import { ApiError } from "../../services/ApiService";

const mockLogin = jest.fn();
jest.mock("../../context/AuthContext", () => ({ useAuth: () => ({ login: mockLogin }) }));

const navigation = { navigate: jest.fn() } as never;
const route = {} as never;

beforeEach(() => mockLogin.mockReset());

describe("LoginScreen", () => {
  it("shows validation messages and does not call the API for an invalid form", async () => {
    await render(<LoginScreen navigation={navigation} route={route} />);
    await fireEvent.press(screen.getByRole("button", { name: "Masuk" }));
    expect(await screen.findByText("Masukkan alamat email yang valid.")).toBeTruthy();
    expect(screen.getByText("Kata sandi minimal 10 karakter.")).toBeTruthy();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("logs in with the typed email and password", async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    await render(<LoginScreen navigation={navigation} route={route} />);
    await fireEvent.changeText(screen.getByLabelText("Email"), "pendamping@example.test");
    await fireEvent.changeText(screen.getByLabelText("Kata sandi"), "sample-password-123");
    await fireEvent.press(screen.getByRole("button", { name: "Masuk" }));
    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith({ email: "pendamping@example.test", password: "sample-password-123" }));
  });

  it("shows the server's error in Indonesian when the password is wrong", async () => {
    mockLogin.mockRejectedValueOnce(new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect"));
    await render(<LoginScreen navigation={navigation} route={route} />);
    await fireEvent.changeText(screen.getByLabelText("Email"), "pendamping@example.test");
    await fireEvent.changeText(screen.getByLabelText("Kata sandi"), "wrong-password-1");
    await fireEvent.press(screen.getByRole("button", { name: "Masuk" }));
    expect(await screen.findByText(/Email atau kata sandi belum cocok/)).toBeTruthy();
  });
});
