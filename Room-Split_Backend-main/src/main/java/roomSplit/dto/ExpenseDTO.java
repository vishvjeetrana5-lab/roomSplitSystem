package roomSplit.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ExpenseDTO {

    private Long id;
    private Double amount;
    private String description;
    private String category;
    private Long paidBy;
    private String paidByName;
    private LocalDate date;
    private String splitMethod;
    private Integer totalMembers;
    private List<ExpenseSplitDTO> splits;
    private LocalDateTime createdAt;
}
