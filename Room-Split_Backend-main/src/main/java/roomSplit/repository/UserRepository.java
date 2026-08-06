package roomSplit.repository;

import org.springframework.data.jpa.repository.Query;
import roomSplit.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByPhoneNumber(String mobile);

}
