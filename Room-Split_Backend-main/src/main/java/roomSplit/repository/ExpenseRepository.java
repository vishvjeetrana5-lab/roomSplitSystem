package roomSplit.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import roomSplit.dto.ReportResponse;
import roomSplit.entity.Expense;

import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    @Query("SELECT e FROM Expense e WHERE e.paidBy.id = :userId ORDER BY e.date DESC")
    List<Expense> findAllOrderByDateDesc(@Param("userId") Long userId);

    @Query("SELECT DISTINCT e FROM Expense e LEFT JOIN e.splits s " +
            "WHERE e.paidBy.id = :userId  " +
            "ORDER BY e.date DESC")
    List<Expense> findAllByUserInvolvement(@Param("userId") Long userId);

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM Expense e WHERE e.paidBy.id = :userId")
    Double sumAmountByPaidBy(@Param("userId") Long userId);
}
