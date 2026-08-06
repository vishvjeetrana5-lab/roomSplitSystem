package roomSplit.service;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import roomSplit.dto.AddExpenseRequest;
import roomSplit.dto.ReportResponse;
import roomSplit.dto.Response;
import roomSplit.entity.Expense;

import java.util.List;

public interface ExpenseService {

    Response addExpense(AddExpenseRequest request);

    Response getAllExpenses(long userId);

    ReportResponse getReport(java.time.LocalDate fromDate,
                             java.time.LocalDate toDate,Long userId);

    Response deleteExpense (Long id);

}
