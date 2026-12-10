module Mac(input wire clk, input wire [7:0] a, input wire [7:0] b, input wire [15:0] acc, output reg [16:0] y);
    reg [15:0] p;
    always @(posedge clk) begin
        p <= a * b;
        y <= p + acc;
    end
endmodule
