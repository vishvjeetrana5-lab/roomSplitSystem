package roomSplit.service;

import roomSplit.dto.LoginRequest;
import roomSplit.dto.RegisterRequest;
import roomSplit.dto.Response;
import roomSplit.dto.UserDTO;
import roomSplit.entity.User;

import java.util.Map;

public interface UserService {
    Response registerUser(RegisterRequest registerRequest);

    Response loginUser(LoginRequest loginRequest);
//
//    Response getAllUsers();
//
//    User getCurrentLoggedInUser();
//
//    Response updateUser(Long id, UserDTO userDTO);
//
//    Response deleteUser(Long id);
//
//    Response getUserTransactions(Long id);

    Response forgotPassword(Map<String,String> map);

}
