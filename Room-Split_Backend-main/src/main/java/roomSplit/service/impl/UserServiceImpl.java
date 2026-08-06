package roomSplit.service.impl;

import roomSplit.dto.LoginRequest;
import roomSplit.dto.RegisterRequest;
import roomSplit.dto.Response;
import roomSplit.dto.UserDTO;
import roomSplit.entity.User;
import roomSplit.exceptions.InvalidCredentialsException;
import roomSplit.exceptions.NotFoundException;
import roomSplit.repository.UserRepository;
import roomSplit.security.JwtUtils;
import roomSplit.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ModelMapper modelMapper;
    private final JwtUtils jwtUtils;

    @Override
    public Response registerUser(RegisterRequest registerRequest) {

        User userToSave = User.builder()
                .name(registerRequest.getName())
                .email(registerRequest.getEmail())
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .phoneNumber(registerRequest.getPhoneNumber())
                .build();

        userRepository.save(userToSave);

        return Response.builder()
                .status(200)
                .message("user created successfully")
                .build();
    }

    @Override
    public Response loginUser(LoginRequest loginRequest) {
        User user = userRepository.findByPhoneNumber(loginRequest.getMobile())
                .orElseThrow(() -> new NotFoundException("User not found"));


        if (!passwordEncoder.matches(loginRequest.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException("password does not match");
        }
        String token = jwtUtils.generateToken(user.getPhoneNumber());

        return Response.builder()
                .status(200)
                .message("Login successful")
                .token(token)
                .expirationTime("6 month")
                .user(UserDTO.builder()
                        .id(user.getId())
                        .name(user.getName())
                        .email(user.getEmail())
                        .phoneNumber(user.getPhoneNumber())
                        .build())
                .build();

    }

    @Override
    public Response forgotPassword(Map<String, String> map){

        User user = userRepository.findByPhoneNumber(map.get("mobile"))
                .orElseThrow(() -> new NotFoundException("User not Found"));

        user.setPassword(passwordEncoder.encode(map.get("newPassword")));

        userRepository.save(user);

        return Response.builder()
                .status(200)
                .message("Password changed successfully")
                .build();
    }



//    @Override
//    public Response getAllUsers() {
//        List<User> users = userRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
//
//        List<UserDTO> userDTOS = modelMapper.map(users, new TypeToken<List<UserDTO>>() {}.getType());
//
//        userDTOS.forEach(userDTO -> userDTO.setTransactions(null));
//
//        return Response.builder()
//                .status(200)
//                .message("success")
//                .users(userDTOS)
//                .build();
//    }
//
//    @Override
//    public User getCurrentLoggedInUser() {
//        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
//
//        String email = authentication.getName();
//
//        User user = userRepository.findByEmail(email)
//                .orElseThrow(()-> new NotFoundException("User Not Found"));
//
//        user.setTransactions(null);
//
//        return user;
//    }
//
//    @Override
//    public Response updateUser(Long id, UserDTO userDTO) {
//
//        User existingUser = userRepository.findById(id)
//                .orElseThrow(()-> new NotFoundException("User Not Found"));
//
//        if (userDTO.getEmail() != null) existingUser.setEmail(userDTO.getEmail());
//        if (userDTO.getName() != null) existingUser.setName(userDTO.getName());
//        if (userDTO.getPhoneNumber() != null) existingUser.setPhoneNumber(userDTO.getPhoneNumber());
//        if (userDTO.getRole() != null) existingUser.setRole(userDTO.getRole());
//
//        if (userDTO.getPassword() != null && !userDTO.getPassword().isEmpty()) {
//            existingUser.setPhoneNumber(passwordEncoder.encode(userDTO.getPassword()));
//        }
//
//        userRepository.save(existingUser);
//
//        return Response.builder()
//                .status(200)
//                .message("User Successfully updated")
//                .build();
//    }
//
//    @Override
//    public Response deleteUser(Long id) {
//
//         userRepository.findById(id)
//                .orElseThrow(()-> new NotFoundException("User Not Found"));
//         userRepository.deleteById(id);
//
//        return Response.builder()
//                .status(200)
//                .message("User Successfully Deleted")
//                .build();
//    }
//
//    @Override
//    public Response getUserTransactions(Long id) {
//        User user = userRepository.findById(id)
//                .orElseThrow(()-> new NotFoundException("User Not Found"));
//
//        UserDTO userDTO = modelMapper.map(user, UserDTO.class);
//
//        userDTO.getTransactions().forEach(transactionDTO -> {
//            transactionDTO.setUser(null);
//            transactionDTO.setSupplier(null);
//        });
//
//        return Response.builder()
//                .status(200)
//                .message("success")
//                .user(userDTO)
//                .build();
//    }
//

}
