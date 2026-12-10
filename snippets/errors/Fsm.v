module Fsm(input wire clk, input wire rst, input wire start, input wire done, output wire busy);
    localparam IDLE = 2'd0, RUN = 2'd1, DONE = 2'd2;
    reg [1:0] state;
    always @(posedge clk) begin
        if (rst) state <= IDLE;
        else case (state)
            IDLE: if (start) state <= RUN;
            RUN: if (done) state <= DONE;
        endcase
    end
    assign busy = (state != IDLE);
endmodule
