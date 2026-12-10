module Xcond(input wire clk, input wire [7:0] d, output reg [7:0] y);
    reg mode;
    always @(posedge clk) mode <= mode;
    always @(*) begin
        if (mode) y = d;
        else y = 8'd0;
    end
endmodule
