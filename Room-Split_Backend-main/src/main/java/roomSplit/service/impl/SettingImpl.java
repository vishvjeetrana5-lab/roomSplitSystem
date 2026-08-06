package roomSplit.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.modelmapper.TypeToken;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import roomSplit.dto.Response;
import roomSplit.dto.UserDTO;
import roomSplit.entity.User;
import roomSplit.exceptions.NotFoundException;
import roomSplit.repository.UserRepository;
import roomSplit.service.SettingService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class SettingImpl implements SettingService {

    private final UserRepository userRepository;

    private final ModelMapper modelMapper;

    @Override
    public Map<String, Object> getCurrentLoggedInUser(String mobile) {
        User user = userRepository
                .findByPhoneNumber(mobile)
                .orElseThrow(() -> new NotFoundException("User not found"));

        Map<String,Object> response = new HashMap<>();
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put("mobile", user.getPhoneNumber());
        return  response;
    }

    @Override
    public Response getAllUsers(String mobile) {
        List<User> users = userRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));

        List<UserDTO> userDTOS = modelMapper.map(users, new TypeToken<List<UserDTO>>() {}.getType());

        return Response.builder()
                .status(200)
                .message("success")
                .users(userDTOS)
                .build();
    }
}
