module Cdc(input wire clk, input wire fclk, input wire button, output wire seen);
    reg pressed;
    always @(posedge clk) pressed <= button;

    reg q;
    always @(posedge fclk) q <= pressed;
    assign seen = q;
endmodule
