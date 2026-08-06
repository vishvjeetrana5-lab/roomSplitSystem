package roomSplit.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import roomSplit.entity.ExpenseSplit;

import java.util.List;

public interface ExpenseSplitRepository extends JpaRepository<ExpenseSplit, Long> {

    List<ExpenseSplit> findByUserId(Long userId);
    // Splits for expenses paid by a specific user, excluding their own split (used for "Owed to You")
    @Query("SELECT s FROM ExpenseSplit s WHERE s.expense.paidBy.id = :userId AND s.user.id <> :userId")
    List<ExpenseSplit> findSplitsForExpensesPaidBy(@Param("userId") Long userId);

    // Total share amount owed by a user across all expenses (used for settlement matrix)
    @Query("SELECT COALESCE(SUM(s.shareAmount), 0) FROM ExpenseSplit s WHERE s.user.id = :userId")
    Double sumShareAmountByUserId(@Param("userId") Long userId);
}
