package roomSplit.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ExpenseSplitDTO {

    private Long id;
    private Long expenseId;
    private Long userId;
    private String userName;
    private Double shareAmount;
    private String status; // PAID | UNPAID
}
