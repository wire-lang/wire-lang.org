module Prio (
    input wire [3:0] req,
    output reg [1:0] grant,
    output wire valid
);
    always @(*) begin
        casez (req)
            4'b???1: grant = 2'd0;
            4'b??10: grant = 2'd1;
            4'b?100: grant = 2'd2;
            default: grant = 2'd3;
        endcase
    end
    assign valid = |req;
endmodule
