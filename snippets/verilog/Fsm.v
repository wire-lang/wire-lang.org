module Fsm (
    input wire clk,
    input wire rst,
    input wire start,
    input wire done,
    output wire busy
);
    localparam IDLE = 2'd0, RUN = 2'd1, DONE = 2'd2;
    reg [1:0] state, next;
    always @(*) begin
        next = state;
        case (state)
            IDLE: if (start) next = RUN;
            RUN: if (done) next = DONE;
            DONE: next = IDLE;
            default: next = IDLE;
        endcase
    end
    always @(posedge clk) begin
        if (rst) state <= IDLE;
        else state <= next;
    end
    assign busy = (state != IDLE);
endmodule
