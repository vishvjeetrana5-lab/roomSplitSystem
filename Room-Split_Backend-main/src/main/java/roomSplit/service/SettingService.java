package roomSplit.service;

import org.springframework.security.core.Authentication;
import roomSplit.dto.Response;
import roomSplit.entity.User;

import java.util.Map;

public interface SettingService {

    Map<String,Object> getCurrentLoggedInUser(String mobile);

        Response getAllUsers(String mobile);
}
